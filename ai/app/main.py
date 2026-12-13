# ai/app/main.py

import asyncio
import logging
import re
import uuid
from contextlib import asynccontextmanager
from typing import Callable

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.health import router as health_router
from app.api.routes import router as api_router
from app.core.config import get_settings
from app.core.logging import configure_logging
from app.providers.nvidia import NVIDIAProvider
from app.services.extraction import ExtractionError, ExtractionService


settings = get_settings()
configure_logging(settings.log_level)

logger = logging.getLogger(__name__)


def _new_request_id() -> str:
    return str(uuid.uuid4())


def _safe_request_id(value: str | None) -> str:
    if not value:
        return _new_request_id()

    value = value.strip()

    if len(value) > 128 or not re.fullmatch(
        r"[A-Za-z0-9._:-]+",
        value,
    ):
        return _new_request_id()

    return value


def _error_response(
    request: Request,
    status_code: int,
    code: str,
    message: str,
) -> JSONResponse:
    request_id = getattr(request.state, "request_id", None) or _new_request_id()

    return JSONResponse(
        status_code=status_code,
        content={
            "error": {
                "code": code,
                "message": message,
                "requestId": request_id,
            },
        },
        headers={
            settings.request_id_header: request_id,
            "Cache-Control": "no-store",
        },
    )


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.settings = settings
    app.state.extraction_semaphore = asyncio.Semaphore(
        settings.max_concurrent_extractions
    )

    provider: NVIDIAProvider | None = None
    extraction_service: ExtractionService | None = None

    if settings.environment == "production":
        if not settings.service_api_key:
            raise RuntimeError(
                "AI_SERVICE_API_KEY is required in production."
            )

        if not settings.nvidia_api_key:
            raise RuntimeError(
                "NVIDIA_API_KEY is required in production."
            )

        if not settings.allowed_document_hosts:
            raise RuntimeError(
                "AI_ALLOWED_DOCUMENT_HOSTS is required in production."
            )

    if settings.cors_enabled and not settings.cors_origins:
        raise RuntimeError(
            "AI_CORS_ORIGINS must contain at least one "
            "origin when CORS is enabled."
        )

    try:
        provider = NVIDIAProvider(settings)
        extraction_service = ExtractionService(
            settings,
            provider=provider,
        )
        app.state.nvidia_provider = provider
        app.state.extraction_service = extraction_service

        yield

    finally:
        if extraction_service is not None:
            try:
                await extraction_service.close()
            except Exception:
                logger.exception("Extraction service cleanup failed.")
        if provider is not None:
            try:
                await provider.close()
            except Exception:
                logger.exception("NVIDIA provider cleanup failed.")


app = FastAPI(
    title=settings.service_name,
    version=settings.service_version,
    description="Document AI service for ReLeaf 2.0.",
    lifespan=lifespan,
)


if settings.cors_enabled and settings.cors_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_credentials=False,
        allow_methods=["GET", "POST"],
        allow_headers=[
            "Content-Type",
            settings.request_id_header,
            settings.service_auth_header,
        ],
    )


@app.middleware("http")
async def request_size_middleware(
    request: Request,
    call_next: Callable,
):
    if request.method in {"POST", "PUT", "PATCH"}:
        content_length = request.headers.get("content-length")

        if content_length:
            try:
                declared_size = int(content_length)
            except ValueError:
                return _error_response(
                    request,
                    400,
                    "INVALID_CONTENT_LENGTH",
                    "Invalid Content-Length header.",
                )

            if declared_size < 0:
                return _error_response(
                    request,
                    400,
                    "INVALID_CONTENT_LENGTH",
                    "Invalid Content-Length header.",
                )

            if declared_size > settings.max_request_body_bytes:
                return _error_response(
                    request,
                    413,
                    "REQUEST_BODY_TOO_LARGE",
                    "Request body is too large.",
                )
        else:
            body_chunks: list[bytes] = []
            total_bytes = 0

            async for chunk in request.stream():
                total_bytes += len(chunk)

                if total_bytes > settings.max_request_body_bytes:
                    return _error_response(
                        request,
                        413,
                        "REQUEST_BODY_TOO_LARGE",
                        "Request body is too large.",
                    )

                body_chunks.append(chunk)

            request._body = b"".join(body_chunks)

    return await call_next(request)


@app.middleware("http")
async def request_context_middleware(
    request: Request,
    call_next: Callable,
):
    request_id = _safe_request_id(
        request.headers.get(settings.request_id_header)
    )
    request.state.request_id = request_id

    response = await call_next(request)

    response.headers[settings.request_id_header] = request_id
    response.headers.setdefault("Cache-Control", "no-store")

    return response


@app.middleware("http")
async def security_headers_middleware(
    request: Request,
    call_next: Callable,
):
    response = await call_next(request)

    response.headers.setdefault(
        "X-Content-Type-Options",
        "nosniff",
    )
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    response.headers.setdefault(
        "Permissions-Policy",
        "camera=(), microphone=(), geolocation=()",
    )
    response.headers.setdefault("Cache-Control", "no-store")

    return response


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request,
    exc: RequestValidationError,
):
    return _error_response(
        request,
        422,
        "VALIDATION_ERROR",
        "Request validation failed.",
    )


@app.exception_handler(ExtractionError)
async def extraction_exception_handler(
    request: Request,
    exc: ExtractionError,
):
    logger.warning(
        "Document extraction failed request_id=%s reason=%s",
        getattr(request.state, "request_id", "unknown"),
        str(exc),
    )

    return _error_response(
        request,
        getattr(exc, "status_code", 502),
        getattr(
            exc,
            "code",
            "DOCUMENT_EXTRACTION_FAILED",
        ),
        str(exc),
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(
    request: Request,
    exc: Exception,
):
    logger.exception(
        "Unexpected server error request_id=%s",
        getattr(request.state, "request_id", "unknown"),
    )

    return _error_response(
        request,
        500,
        "INTERNAL_SERVER_ERROR",
        "An unexpected server error occurred.",
    )


app.include_router(health_router)
app.include_router(api_router)