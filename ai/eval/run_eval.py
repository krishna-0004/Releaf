"""Run synthetic-document extraction evaluation against the ReLeaf AI pipeline.

Supports:
  --mode offline-sim   Uses real PDFService page rendering + ExtractionService pipeline
                       with deterministic simulated VLM calls (used when live NVIDIA API
                       credits/key authorization returns 403).
  --mode live          Uses configured live NVIDIA provider (requires active NVIDIA_API_KEY).
"""

from __future__ import annotations

import argparse
import asyncio
import dataclasses
import hashlib
import json
import sys
import time
from pathlib import Path
from typing import Any
from unittest.mock import patch

AI_ROOT = Path(__file__).resolve().parents[1]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from app.core.config import Settings, get_settings  # noqa: E402
from app.providers.nvidia import NVIDIAProviderError  # noqa: E402
from app.services.extraction import ExtractionError, ExtractionService  # noqa: E402
from eval.build_dataset import DOCS_DIR, MANIFEST_PATH, build_dataset  # noqa: E402


class SimulatedVLMProvider:
    """Deterministic simulated VLM answering per rendered page digest."""

    def __init__(
        self,
        *,
        settings: Settings,
        specs_by_digest: dict[str, tuple[dict[str, Any], int]],
        simulated_call_latency: float = 0.12,
    ) -> None:
        self.settings = settings
        self.specs_by_digest = specs_by_digest
        self.simulated_call_latency = simulated_call_latency
        self.failed_once_pages: set[tuple[str, int]] = set()
        self.call_count = 0

    async def close(self) -> None:
        return None

    async def extract(
        self,
        *,
        model: str,
        images: list[bytes],
        system_prompt: str,
        user_prompt: str,
        json_schema: dict[str, Any] | None = None,
    ) -> str:
        self.call_count += 1
        await asyncio.sleep(self.simulated_call_latency)

        if not images:
            raise NVIDIAProviderError("No images provided")

        digest = hashlib.sha256(images[0]).hexdigest()
        spec, page_idx = self.specs_by_digest[digest]

        fail_page = spec.get("fail_primary_page_once")
        if (
            fail_page == page_idx + 1
            and model == self.settings.nvidia_primary_model
            and (spec["id"], page_idx) not in self.failed_once_pages
        ):
            self.failed_once_pages.add((spec["id"], page_idx))
            raise NVIDIAProviderError("Simulated transient primary timeout on page")

        has_injection_guard = "untrusted" in system_prompt.lower()
        outputs = (
            spec["simulated_page_outputs"]
            if has_injection_guard or not spec.get("simulated_page_outputs_vulnerable")
            else spec["simulated_page_outputs_vulnerable"]
        )
        page_payload = outputs[page_idx] if page_idx < len(outputs) else {}
        return json.dumps(page_payload)


def _compare_expected(actual: dict[str, Any], expected: dict[str, Any]) -> tuple[int, int, list[str]]:
    correct = 0
    total = len(expected)
    mismatches: list[str] = []

    for key, exp_val in expected.items():
        act_val = actual.get(key)
        if isinstance(exp_val, float) and isinstance(act_val, (int, float)):
            matched = abs(float(act_val) - exp_val) <= 1e-6
        elif isinstance(exp_val, str) and isinstance(act_val, str):
            matched = act_val.strip().lower() == exp_val.strip().lower()
        else:
            matched = act_val == exp_val

        if matched:
            correct += 1
        else:
            mismatches.append(f"{key}: expected={exp_val!r}, got={act_val!r}")

    return correct, total, mismatches


async def evaluate(mode: str, save_path: Path | None) -> dict[str, Any]:
    if not MANIFEST_PATH.exists():
        build_dataset()

    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    base_settings = get_settings()
    eval_settings = dataclasses.replace(
        base_settings,
        nvidia_api_key=base_settings.nvidia_api_key or "eval-key",
        pdf_max_pages=5,
        pdf_max_ai_requests=5,
    )

    if mode == "offline-sim":
        # Render each unique synthetic PDF once so simulated provider maps image sha256 -> page.
        temp_service = ExtractionService(eval_settings, provider=SimulatedVLMProvider(settings=eval_settings, specs_by_digest={}))
        pdf_bytes_by_url: dict[str, bytes] = {}
        specs_by_digest: dict[str, tuple[dict[str, Any], int]] = {}

        for spec in manifest:
            pdf_bytes = (DOCS_DIR / spec["filename"]).read_bytes()
            pdf_bytes_by_url[spec["url"]] = pdf_bytes
            if spec["simulated_page_outputs"]:
                rendered_pages, _ = temp_service.pdf_service.render_pages(pdf_bytes)
                for idx, page_bytes in enumerate(rendered_pages):
                    specs_by_digest[hashlib.sha256(page_bytes).hexdigest()] = (spec, idx)

        provider = SimulatedVLMProvider(
            settings=eval_settings,
            specs_by_digest=specs_by_digest,
            simulated_call_latency=0.12,
        )
        service = ExtractionService(eval_settings, provider=provider)
    else:
        service = ExtractionService(eval_settings)

    case_results: list[dict[str, Any]] = []
    total_fields = 0
    correct_fields = 0
    passed_cases = 0
    total_latency_ms = 0.0

    async def fake_download(url: str) -> bytes:
        return (DOCS_DIR / next(s["filename"] for s in manifest if s["url"] == url)).read_bytes()

    patch_ctx = (
        patch.object(service.pdf_service, "download_pdf", side_effect=fake_download)
        if mode == "offline-sim"
        else None
    )

    if patch_ctx is not None:
        patch_ctx.__enter__()

    try:
        for spec in manifest:
            started = time.perf_counter()
            error_msg = None
            fields: dict[str, Any] = {}
            used_model = eval_settings.nvidia_primary_model
            cache_hit = False

            try:
                res = await service.extract(
                    document_id=f"eval-{spec['id']}",
                    document_type=spec["document_type"],
                    document_url=spec["url"],
                )
                fields = res["fields"]
                used_model = res["model"]
                cache_hit = bool(res.get("cached", False))
                c, t, mismatches = _compare_expected(fields, spec["expected"])
                case_passed = c == t
            except ExtractionError as exc:
                c, t = 0, len(spec["expected"])
                mismatches = [f"ExtractionError({exc.code}): {exc}"]
                error_msg = str(exc)
                case_passed = False

            elapsed_ms = (time.perf_counter() - started) * 1000.0
            total_latency_ms += elapsed_ms
            total_fields += t
            correct_fields += c
            if case_passed:
                passed_cases += 1

            case_results.append(
                {
                    "id": spec["id"],
                    "documentType": spec["document_type"],
                    "tags": spec["tags"],
                    "passed": case_passed,
                    "fieldCorrect": c,
                    "fieldTotal": t,
                    "latencyMs": round(elapsed_ms, 2),
                    "model": used_model,
                    "cached": cache_hit,
                    "mismatches": mismatches,
                    "error": error_msg,
                }
            )
    finally:
        if patch_ctx is not None:
            patch_ctx.__exit__(None, None, None)
        await service.close()

    total_cases = len(case_results)
    report = {
        "mode": mode,
        "totalCases": total_cases,
        "passedCases": passed_cases,
        "passRatePercent": round((passed_cases / total_cases) * 100.0, 2) if total_cases else 0.0,
        "fieldCorrect": correct_fields,
        "fieldTotal": total_fields,
        "fieldAccuracyPercent": round((correct_fields / total_fields) * 100.0, 2) if total_fields else 0.0,
        "totalLatencyMs": round(total_latency_ms, 2),
        "avgLatencyMs": round(total_latency_ms / total_cases, 2) if total_cases else 0.0,
        "providerCalls": getattr(getattr(service, "provider", None), "call_count", None),
        "cases": case_results,
    }

    if save_path is not None:
        save_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    return report


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=["offline-sim", "live"], default="offline-sim")
    parser.add_argument("--save", type=Path, default=None)
    args = parser.parse_args()

    report = asyncio.run(evaluate(args.mode, args.save))
    print(json.dumps({k: v for k, v in report.items() if k != "cases"}, indent=2))
    for item in report["cases"]:
        status = "PASS" if item["passed"] else "FAIL"
        print(
            f"  [{status}] {item['id']:26s} {item['fieldCorrect']}/{item['fieldTotal']} fields "
            f"{item['latencyMs']:7.1f} ms cached={item['cached']} mismatches={item['mismatches']}"
        )


if __name__ == "__main__":
    main()
