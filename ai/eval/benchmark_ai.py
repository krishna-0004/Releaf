"""Local performance benchmark for the ReLeaf AI microservice (FastAPI + PyMuPDF)."""

from __future__ import annotations

import asyncio
import dataclasses
import json
import os
import platform
import subprocess
import sys
import time
from pathlib import Path

import httpx

AI_ROOT = Path(__file__).resolve().parents[1]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from app.core.config import get_settings  # noqa: E402
from app.services.extraction import ExtractionCache, ExtractionService  # noqa: E402
from app.services.pdf import PDFService  # noqa: E402
from eval.build_dataset import DOCS_DIR, build_dataset  # noqa: E402


def percentile(sorted_vals: list[float], p: float) -> float:
    if not sorted_vals:
        return 0.0
    idx = min(len(sorted_vals) - 1, max(0, int((p / 100.0) * len(sorted_vals) + 0.999999) - 1))
    return sorted_vals[idx]


def summarize(latencies_ms: list[float], elapsed_s: float, statuses: dict[str, int]) -> dict:
    s = sorted(latencies_ms)
    total = len(s)
    return {
        "requests": total,
        "durationMs": round(elapsed_s * 1000.0, 2),
        "rps": round(total / elapsed_s, 2) if elapsed_s > 0 else 0.0,
        "meanMs": round(sum(s) / total, 2) if total else 0.0,
        "p50Ms": round(percentile(s, 50), 2),
        "p95Ms": round(percentile(s, 95), 2),
        "p99Ms": round(percentile(s, 99), 2),
        "maxMs": round(s[-1], 2) if s else 0.0,
        "statuses": statuses,
    }


async def bench_http_health(base_url: str, total_requests: int, concurrency: int) -> dict:
    latencies: list[float] = []
    statuses: dict[str, int] = {}
    counter = 0
    lock = asyncio.Lock()

    limits = httpx.Limits(max_connections=max(concurrency, 20), max_keepalive_connections=concurrency)
    async with httpx.AsyncClient(base_url=base_url, limits=limits, timeout=10.0) as client:
        # Warmup
        for _ in range(20):
            await client.get("/health")

        async def worker():
            nonlocal counter
            while True:
                async with lock:
                    idx = counter
                    counter += 1
                if idx >= total_requests:
                    break
                t0 = time.perf_counter()
                try:
                    resp = await client.get("/health")
                    key = str(resp.status_code)
                except Exception as exc:
                    key = type(exc).__name__
                latencies.append((time.perf_counter() - t0) * 1000.0)
                statuses[key] = statuses.get(key, 0) + 1

        started = time.perf_counter()
        await asyncio.gather(*(worker() for _ in range(concurrency)))
        elapsed = time.perf_counter() - started

    return summarize(latencies, elapsed, statuses)


def bench_pymupdf_rendering() -> dict:
    if not (DOCS_DIR / "lab_5p_transient_fallback.pdf").exists():
        build_dataset()

    settings = get_settings()
    pdf = PDFService(settings)

    one_page_bytes = (DOCS_DIR / "gst_clean_1p.pdf").read_bytes()
    five_page_bytes = (DOCS_DIR / "lab_5p_transient_fallback.pdf").read_bytes()

    runs_1p = 30
    t0 = time.perf_counter()
    for _ in range(runs_1p):
        pdf.render_pages(one_page_bytes)
    dt_1p = time.perf_counter() - t0

    runs_5p = 15
    t1 = time.perf_counter()
    for _ in range(runs_5p):
        pdf.render_pages(five_page_bytes)
    dt_5p = time.perf_counter() - t1

    return {
        "singlePagePdf": {
            "runs": runs_1p,
            "avgMs": round((dt_1p / runs_1p) * 1000.0, 2),
            "docsPerSecSingleCore": round(runs_1p / dt_1p, 2),
        },
        "fivePagePdf": {
            "runs": runs_5p,
            "avgMs": round((dt_5p / runs_5p) * 1000.0, 2),
            "docsPerSecSingleCore": round(runs_5p / dt_5p, 2),
            "pagesPerSecSingleCore": round((runs_5p * 5) / dt_5p, 2),
        },
    }


async def bench_cached_extract_path() -> dict:
    class DummyProvider:
        async def close(self):
            return None

        async def extract(self, **kwargs):
            return "{}"

    base = get_settings()
    settings = dataclasses.replace(
        base,
        nvidia_api_key="bench-key",
        ai_cache_ttl_seconds=300,
    )
    cache = ExtractionCache(max_entries=128, ttl_seconds=300)
    url = "https://res.cloudinary.com/demo/bench/cached.pdf"
    cache_key = (
        "lab_report",
        url,
        settings.nvidia_primary_model,
        settings.nvidia_fallback_model,
    )
    cache.set(
        cache_key,
        {
            "status": "completed",
            "documentId": "seed",
            "documentType": "lab_report",
            "model": settings.nvidia_primary_model,
            "fields": {"ammoniacal_n": 48.2},
            "pageCount": 2,
            "cached": False,
        },
    )
    service = ExtractionService(settings, provider=DummyProvider(), cache=cache)

    latencies: list[float] = []
    total = 500
    t0 = time.perf_counter()
    for i in range(total):
        s0 = time.perf_counter()
        res = await service.extract(
            document_id=f"bench-{i}",
            document_type="lab_report",
            document_url=url,
        )
        assert res["cached"] is True
        latencies.append((time.perf_counter() - s0) * 1000.0)
    elapsed = time.perf_counter() - t0
    return summarize(latencies, elapsed, {"cache_hit": total})


async def main() -> None:
    port = 18123
    env = dict(os.environ)
    env["AI_LOG_LEVEL"] = "WARNING"
    proc = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "uvicorn",
            "app.main:app",
            "--host",
            "127.0.0.1",
            "--port",
            str(port),
            "--log-level",
            "warning",
        ],
        cwd=str(AI_ROOT),
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )

    base_url = f"http://127.0.0.1:{port}"
    try:
        # Wait until Uvicorn responds
        async with httpx.AsyncClient(base_url=base_url, timeout=2.0) as client:
            for _ in range(40):
                try:
                    r = await client.get("/health")
                    if r.status_code == 200:
                        break
                except Exception:
                    await asyncio.sleep(0.2)
            else:
                raise RuntimeError("Uvicorn server failed to become healthy in time")

        health_c10 = await bench_http_health(base_url, 500, 10)
        health_c50 = await bench_http_health(base_url, 500, 50)
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()

    pdf_bench = bench_pymupdf_rendering()
    cache_bench = await bench_cached_extract_path()

    report = {
        "environment": {
            "python": platform.python_version(),
            "platform": platform.platform(),
            "cpuCount": os.cpu_count(),
        },
        "aiHttpHealthSingleWorker": {
            "concurrency10": health_c10,
            "concurrency50": health_c50,
        },
        "pymupdfRenderCpu": pdf_bench,
        "extractionCacheHitPath": cache_bench,
    }
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
