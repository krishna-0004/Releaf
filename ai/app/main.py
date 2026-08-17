# ai/app/main.py
import logging
import time
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.health import router as health_router
from app.core.config import get_settings
from app.core.logging import configure_logging


settings = get_settings()

configure_logging(settings.log_level)

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application startup/shutdown lifecycle.

    Keep this lightweight. Real external resources will be initialized
    here only when later steps actually require them.
    """

    app.state.settings = settings

    logger.info(
        "Starting %s v%s in %s environment",
        settings.service_name,
        settings.service_version,
        settings.environment,
    )

    yield

    logger.info(
        "Shutting down %s",
        settings.service_name,
    )


app = FastAPI(
    title=settings.service_name,
    version=settings.service_version,
    description="AI service for ReLeaf 2.0.",
    lifespan=lifespan,
)


if settings.cors_enabled and settings.cors_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type", settings.request_id_header],
    )


@app.middleware("http")
async def request_context_middleware(
    request: Request,
    call_next,
):
    """
    Add a request ID to every request.

    If the caller already supplies a request ID, preserve it.
    Otherwise generate a new one.

    The ID is useful for correlating backend and AI-service logs.
    """

    incoming_request_id = request.headers.get(
        settings.request_id_header
    )

    request_id = (
        incoming_request_id.strip()
        if incoming_request_id and incoming_request_id.strip()
        else str(uuid.uuid4())
    )

    request.state.request_id = request_id

    start_time = time.perf_counter()

    try:
        response = await call_next(request)
    except Exception:
        duration_ms = (time.perf_counter() - start_time) * 1000

        logger.exception(
            "Unhandled request error | method=%s path=%s request_id=%s duration_ms=%.2f",
            request.method,
            request.url.path,
            request_id,
            duration_ms,
        )

        return JSONResponse(
            status_code=500,
            content={
                "error": {
                    "code": "INTERNAL_SERVER_ERROR",
                    "message": "An unexpected server error occurred.",
                    "requestId": request_id,
                }
            },
            headers={
                settings.request_id_header: request_id,
            },
        )

    duration_ms = (time.perf_counter() - start_time) * 1000

    response.headers[settings.request_id_header] = request_id

    logger.info(
        "Request completed | method=%s path=%s status=%s request_id=%s duration_ms=%.2f",
        request.method,
        request.url.path,
        response.status_code,
        request_id,
        duration_ms,
    )

    return response


@app.middleware("http")
async def security_headers_middleware(
    request: Request,
    call_next,
):
    """
    Add conservative security headers.

    These are safe defaults for the API service and do not contain
    application-specific security policy.
    """

    response = await call_next(request)

    response.headers.setdefault(
        "X-Content-Type-Options",
        "nosniff",
    )

    response.headers.setdefault(
        "X-Frame-Options",
        "DENY",
    )

    response.headers.setdefault(
        "Referrer-Policy",
        "no-referrer",
    )

    response.headers.setdefault(
        "Cache-Control",
        "no-store",
    )

    return response


@app.exception_handler(Exception)
async def unhandled_exception_handler(
    request: Request,
    exc: Exception,
):
    """
    Final safety net for unexpected application errors.

    Never expose exception details, stack traces, API keys, prompts,
    provider responses, or internal implementation details to clients.
    """

    request_id = getattr(
        request.state,
        "request_id",
        str(uuid.uuid4()),
    )

    logger.exception(
        "Unhandled application exception | method=%s path=%s request_id=%s",
        request.method,
        request.url.path,
        request_id,
    )

    return JSONResponse(
        status_code=500,
        content={
            "error": {
                "code": "INTERNAL_SERVER_ERROR",
                "message": "An unexpected server error occurred.",
                "requestId": request_id,
            }
        },
        headers={
            settings.request_id_header: request_id,
        },
    )


app.include_router(health_router)