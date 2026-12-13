# ai/app/services/pdf.py

import asyncio
import ipaddress
import socket
from urllib.parse import urlparse

import httpx
import pymupdf

from app.core.config import Settings


class PDFProcessingError(Exception):
    pass


class PDFService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def validate_url(self, url: str) -> str:
        if not isinstance(url, str):
            raise PDFProcessingError("Document URL is invalid.")

        parsed = urlparse(url.strip())

        if (
            parsed.scheme.lower() != "https"
            or not parsed.hostname
            or parsed.port not in (None, 443)
            or parsed.username is not None
            or parsed.password is not None
            or parsed.fragment
        ):
            raise PDFProcessingError(
                "Document URL must be a valid HTTPS URL."
            )

        hostname = parsed.hostname.lower().rstrip(".")

        if hostname not in {
            host.lower().rstrip(".")
            for host in self.settings.allowed_document_hosts
        }:
            raise PDFProcessingError("Document URL host is not allowed.")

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
        )

    async def _validate_host(self, hostname: str) -> list[str]:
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

        seen: set[str] = set()
        addresses: list[str] = []
        for result in results:
            if not result[4]:
                continue
            addr = result[4][0]
            if addr not in seen:
                seen.add(addr)
                addresses.append(addr)

        if (
            not addresses
            or any(
                not self._is_public_ip(address)
                for address in addresses
            )
        ):
            raise PDFProcessingError(
                "Document host is not publicly accessible."
            )

        # Prefer IPv4 addresses first when both v4 and v6 exist.
        addresses.sort(
            key=lambda addr: ipaddress.ip_address(addr).version
        )
        return addresses

    @staticmethod
    def _build_pinned_url(url: str, ip_address: str) -> str:
        parsed = urlparse(url.strip())
        formatted_ip = (
            f"[{ip_address}]"
            if ipaddress.ip_address(ip_address).version == 6
            else ip_address
        )
        netloc = f"{formatted_ip}:443"
        return parsed._replace(netloc=netloc).geturl()

    @staticmethod
    def _validate_pdf_signature(data: bytes) -> None:
        if not data or not data.startswith(b"%PDF-"):
            raise PDFProcessingError(
                "Downloaded file is not a valid PDF."
            )

    async def download_pdf(self, url: str) -> bytes:
        hostname = self.validate_url(url)
        validated_ips = await self._validate_host(hostname)
        pinned_url = self._build_pinned_url(url, validated_ips[0])

        timeout = httpx.Timeout(
            self.settings.pdf_download_timeout_seconds
        )
        data = bytearray()

        try:
            async with httpx.AsyncClient(
                timeout=timeout,
                follow_redirects=False,
                trust_env=False,
                headers={
                    "Host": hostname,
                    "Accept": "application/pdf,application/octet-stream",
                    "User-Agent": "ReLeaf-AI-Service/1.0",
                },
            ) as client:
                async with client.stream(
                    "GET",
                    pinned_url,
                    extensions={"sni_hostname": hostname},
                ) as response:
                    if response.status_code != 200:
                        raise PDFProcessingError(
                            "Document download failed."
                        )

                    content_length = response.headers.get(
                        "content-length"
                    )

                    if content_length:
                        try:
                            declared_size = int(content_length)
                        except ValueError as exc:
                            raise PDFProcessingError(
                                "Invalid document size."
                            ) from exc

                        if (
                            declared_size < 0
                            or declared_size
                            > self.settings.pdf_max_download_bytes
                        ):
                            raise PDFProcessingError(
                                "Document is too large."
                            )

                    async for chunk in response.aiter_bytes(
                        chunk_size=131_072
                    ):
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
            raise PDFProcessingError(
                "Document download timed out."
            ) from exc
        except httpx.HTTPError as exc:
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
            images: list[bytes] = []

            for page_index in range(page_count):
                page = document.load_page(page_index)
                pixmap = page.get_pixmap(
                    matrix=matrix,
                    alpha=False,
                )
                image = pixmap.tobytes(
                    "jpeg",
                    jpg_quality=self.settings.pdf_image_quality,
                )

                if not image:
                    raise PDFProcessingError(
                        "PDF page rendering failed."
                    )

                images.append(image)

            return images, page_count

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