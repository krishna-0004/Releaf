# ai/app/services/pdf.py

import asyncio
import ipaddress
import logging
import socket
from urllib.parse import urlparse

import httpx
import pymupdf

from app.core.config import Settings

logger = logging.getLogger(__name__)


class PDFProcessingError(Exception):
    """
    Safe PDF-processing exception.

    Internal network/provider details should not be exposed
    through this exception.
    """


class PDFService:
    """
    Secure PDF downloader and renderer.

    Security goals:
    - HTTPS only
    - Explicit hostname allow-list
    - Reject embedded credentials
    - Reject private/reserved IPs
    - No redirects
    - Response-size limits
    - PDF signature validation
    - Page-count limits
    - Rendering limits
    """

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def validate_url(self, url: str) -> str:
        if not isinstance(url, str):
            raise PDFProcessingError("Document URL is invalid.")

        url = url.strip()
        parsed = urlparse(url)

        if (
            parsed.scheme.lower() != "https"
            or not parsed.hostname
            or parsed.username is not None
            or parsed.password is not None
        ):
            raise PDFProcessingError(
                "Document URL must be a valid HTTPS URL."
            )

        if parsed.fragment:
            raise PDFProcessingError(
                "Document URL must not contain a fragment."
            )

        hostname = parsed.hostname.lower().rstrip(".")

        if not hostname:
            raise PDFProcessingError("Document URL host is invalid.")

        allowed_hosts = {
            host.lower().rstrip(".")
            for host in self.settings.allowed_document_hosts
        }

        if hostname not in allowed_hosts:
            raise PDFProcessingError(
                "Document URL host is not allowed."
            )

        return hostname

    @staticmethod
    def _is_public_ip(address: str) -> bool:
        try:
            ip = ipaddress.ip_address(address)
        except ValueError:
            return False

        return (
            not ip.is_private
            and not ip.is_loopback
            and not ip.is_link_local
            and not ip.is_multicast
            and not ip.is_reserved
            and not ip.is_unspecified
            and not ip.is_link_local
        )

    async def _resolve_public_addresses(
        self,
        hostname: str,
    ) -> set[str]:
        try:
            results = await asyncio.to_thread(
                socket.getaddrinfo,
                hostname,
                443,
                type=socket.SOCK_STREAM,
            )
        except OSError as exc:
            raise PDFProcessingError(
                "Document host could not be resolved."
            ) from exc

        addresses = {
            result[4][0]
            for result in results
            if result[4]
        }

        if not addresses:
            raise PDFProcessingError(
                "Document host has no usable address."
            )

        if any(
            not self._is_public_ip(address)
            for address in addresses
        ):
            raise PDFProcessingError(
                "Document host resolves to a private or reserved address."
            )

        return addresses

    async def _validate_resolved_host(
        self,
        hostname: str,
    ) -> None:
        await self._resolve_public_addresses(hostname)

    @staticmethod
    def _validate_pdf_signature(data: bytes) -> None:
        if not data:
            raise PDFProcessingError(
                "Downloaded document is empty."
            )

        if not data.startswith(b"%PDF-"):
            raise PDFProcessingError(
                "Downloaded file is not a valid PDF."
            )

    async def download_pdf(
        self,
        url: str,
    ) -> bytes:
        hostname = self.validate_url(url)
        await self._validate_resolved_host(hostname)

        timeout = httpx.Timeout(
            self.settings.pdf_download_timeout_seconds,
            connect=5.0,
        )

        limits = httpx.Limits(
            max_connections=10,
            max_keepalive_connections=5,
        )

        data = bytearray()

        try:
            async with httpx.AsyncClient(
                timeout=timeout,
                follow_redirects=False,
                limits=limits,
                trust_env=False,
                headers={
                    "Accept": "application/pdf",
                    "User-Agent": "ReLeaf-AI-Service/1.0",
                },
            ) as client:
                async with client.stream("GET", url) as response:
                    if response.status_code in {
                        301,
                        302,
                        303,
                        307,
                        308,
                    }:
                        raise PDFProcessingError(
                            "Document redirects are not allowed."
                        )

                    if response.status_code != 200:
                        raise PDFProcessingError(
                            "Document download failed."
                        )

                    content_type = (
                        response.headers.get(
                            "content-type",
                            "",
                        )
                        .lower()
                        .split(";", 1)[0]
                        .strip()
                    )

                    if content_type not in {
                        "",
                        "application/pdf",
                        "application/octet-stream",
                    }:
                        raise PDFProcessingError(
                            "Document is not a PDF."
                        )

                    content_length = response.headers.get(
                        "content-length"
                    )

                    if content_length:
                        try:
                            declared_size = int(content_length)
                        except ValueError:
                            raise PDFProcessingError(
                                "Invalid document size."
                            )

                        if declared_size < 0:
                            raise PDFProcessingError(
                                "Invalid document size."
                            )

                        if (
                            declared_size
                            > self.settings.pdf_max_download_bytes
                        ):
                            raise PDFProcessingError(
                                "Document is too large."
                            )

                    async for chunk in response.aiter_bytes(
                        chunk_size=65_536
                    ):
                        if not chunk:
                            continue

                        data.extend(chunk)

                        if (
                            len(data)
                            > self.settings.pdf_max_download_bytes
                        ):
                            raise PDFProcessingError(
                                "Document is too large."
                            )

        except PDFProcessingError:
            raise
        except httpx.TimeoutException as exc:
            logger.warning("PDF download timed out.")
            raise PDFProcessingError(
                "Document download timed out."
            ) from exc
        except httpx.HTTPError as exc:
            logger.warning("PDF download failed.")
            raise PDFProcessingError(
                "Document could not be downloaded."
            ) from exc
        except Exception as exc:
            logger.exception(
                "Unexpected PDF download error."
            )
            raise PDFProcessingError(
                "Document could not be downloaded."
            ) from exc

        pdf_bytes = bytes(data)
        self._validate_pdf_signature(pdf_bytes)
        return pdf_bytes

    def render_pages(
        self,
        pdf_bytes: bytes,
    ) -> tuple[list[bytes], int]:
        if not pdf_bytes:
            raise PDFProcessingError("PDF is empty.")

        self._validate_pdf_signature(pdf_bytes)

        try:
            document = pymupdf.open(
                stream=pdf_bytes,
                filetype="pdf",
            )
        except Exception as exc:
            raise PDFProcessingError(
                "PDF could not be opened."
            ) from exc

        try:
            page_count = document.page_count

            if page_count <= 0:
                raise PDFProcessingError(
                    "PDF contains no pages."
                )

            if page_count > self.settings.pdf_max_pages:
                raise PDFProcessingError(
                    "PDF contains too many pages."
                )

            zoom = self.settings.pdf_render_dpi / 72.0
            matrix = pymupdf.Matrix(zoom, zoom)
            rendered_pages: list[bytes] = []

            for page_index in range(page_count):
                try:
                    page = document.load_page(page_index)
                    pixmap = page.get_pixmap(
                        matrix=matrix,
                        alpha=False,
                    )
                    image = pixmap.tobytes(
                        "jpeg",
                        jpg_quality=self.settings.pdf_image_quality,
                    )
                except Exception as exc:
                    raise PDFProcessingError(
                        "PDF page rendering failed."
                    ) from exc

                if not image:
                    raise PDFProcessingError(
                        "PDF page rendering failed."
                    )

                rendered_pages.append(image)

            return rendered_pages, page_count
        except PDFProcessingError:
            raise
        except Exception as exc:
            raise PDFProcessingError(
                "PDF page rendering failed."
            ) from exc
        finally:
            document.close()

    async def prepare_document(
        self,
        url: str,
    ) -> tuple[list[bytes], int]:
        pdf_bytes = await self.download_pdf(url)

        return await asyncio.to_thread(
            self.render_pages,
            pdf_bytes,
        )