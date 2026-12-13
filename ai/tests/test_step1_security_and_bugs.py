import asyncio
import dataclasses
import json
import logging
import socket
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

import httpx

AI_ROOT = Path(__file__).resolve().parents[1]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from app.core.config import Settings, get_settings  # noqa: E402
from app.main import app, settings as app_settings  # noqa: E402
from app.services.extraction import ExtractionService  # noqa: E402
from app.services.pdf import PDFProcessingError, PDFService  # noqa: E402


def make_test_settings(**overrides) -> Settings:
    base = get_settings()
    defaults = {
        "service_api_key": "test-ai-service-key",
        "nvidia_api_key": "test-nvidia-key",
        "max_request_body_bytes": 1024,
        "pdf_max_pages": 5,
        "pdf_max_ai_requests": 5,
    }
    defaults.update(overrides)
    return dataclasses.replace(base, **defaults)


class Step1SecurityAndBugsTests(unittest.TestCase):
    def test_streaming_request_size_limit_rejects_oversized_body_without_content_length(self):
        small_settings = dataclasses.replace(app_settings, max_request_body_bytes=256)

        async def chunked_body():
            for _ in range(10):
                yield b"x" * 64

        async def run_request():
            transport = httpx.ASGITransport(app=app)
            async with httpx.AsyncClient(
                transport=transport, base_url="http://testserver"
            ) as client:
                return await client.post(
                    "/api/v1/documents/extract",
                    headers={
                        app_settings.service_auth_header: app_settings.service_api_key
                    },
                    content=chunked_body(),
                )

        with patch("app.main.settings", small_settings):
            response = asyncio.run(run_request())

        self.assertEqual(response.status_code, 413)
        self.assertEqual(response.json()["error"]["code"], "REQUEST_BODY_TOO_LARGE")

    def test_ssrf_blocks_non_https_private_ips_non_443_and_builds_pinned_url(self):
        pdf = PDFService(make_test_settings())

        for blocked in (
            "http://res.cloudinary.com/demo/doc.pdf",
            "https://localhost/doc.pdf",
            "https://127.0.0.1/doc.pdf",
            "https://169.254.169.254/latest/meta-data",
            "https://res.cloudinary.com:8443/demo/doc.pdf",
        ):
            with self.subTest(url=blocked):
                with self.assertRaises(PDFProcessingError):
                    pdf.validate_url(blocked)

        with patch("app.services.pdf.socket.getaddrinfo") as mock_dns:
            mock_dns.return_value = [
                (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("10.0.0.12", 443))
            ]
            with self.assertRaises(PDFProcessingError):
                asyncio.run(pdf._validate_host("internal.example.com"))

        with patch("app.services.pdf.socket.getaddrinfo") as mock_dns:
            mock_dns.return_value = [
                (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", 443))
            ]
            resolved = asyncio.run(pdf._validate_host("res.cloudinary.com"))
            self.assertEqual(resolved, ["93.184.216.34"])

        self.assertEqual(
            PDFService._build_pinned_url(
                "https://res.cloudinary.com/demo/report.pdf?dl=1", "93.184.216.34"
            ),
            "https://93.184.216.34:443/demo/report.pdf?dl=1",
        )
        self.assertEqual(
            PDFService._build_pinned_url(
                "https://res.cloudinary.com/demo/report.pdf", "2606:2800:220:1::"
            ),
            "https://[2606:2800:220:1::]:443/demo/report.pdf",
        )

    def test_five_page_pdf_budget_and_no_raw_pii_in_logs(self):
        class FakeProvider:
            def __init__(self):
                self.calls = 0

            async def close(self):
                return None

            async def extract(
                self,
                *,
                model: str,
                images: list[bytes],
                system_prompt: str,
                user_prompt: str,
                json_schema=None,
            ) -> str:
                self.calls += 1
                self.last_model = model
                return json.dumps(
                    {
                        "ammoniacal_n": 48.2,
                        "ammoniacal_n_unit": "mg/L",
                        "tkn": 100.0,
                        "tkn_unit": "mg/L",
                        "ph": 7.1,
                        "effluent_volume_kld": 250.0,
                        "effluent_volume_unit": "KLD",
                        "sample_date": "2026-08-26",
                        "lab_name": "SENSITIVE_LAB_999",
                        "nabl_accredited": True,
                        "nabl_accreditation_number": "CERT-SECRET-42",
                        "extraction_notes": "SECRET_OUTLET_77",
                    }
                )

        provider = FakeProvider()
        service = ExtractionService(make_test_settings(), provider=provider)
        fake_pages = [b"page1", b"page2", b"page3", b"page4", b"page5"]

        captured = []

        class CaptureHandler(logging.Handler):
            def emit(self, record):
                captured.append(self.format(record))

        handler = CaptureHandler()
        root_logger = logging.getLogger("app")
        previous_level = root_logger.level
        root_logger.setLevel(logging.INFO)
        root_logger.addHandler(handler)
        try:
            with patch.object(
                service.pdf_service,
                "prepare_document",
                return_value=(fake_pages, 5),
            ):
                result = asyncio.run(
                    service.extract(
                        document_id="doc-5p-test",
                        document_type="lab_report",
                        document_url="https://res.cloudinary.com/demo/5page.pdf",
                    )
                )
        finally:
            root_logger.removeHandler(handler)
            root_logger.setLevel(previous_level)

        self.assertEqual(result["status"], "completed")
        self.assertEqual(result["pageCount"], 5)
        self.assertEqual(provider.calls, 5)
        joined_logs = "\n".join(captured)
        for sensitive in ("SENSITIVE_LAB_999", "CERT-SECRET-42", "SECRET_OUTLET_77"):
            self.assertNotIn(sensitive, joined_logs)


if __name__ == "__main__":
    unittest.main()
