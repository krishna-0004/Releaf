# ai/app/api/health.py

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse


router = APIRouter(
    tags=["Health"],
)


@router.get(
    "/health",
    summary="Process health check",
)
async def health(
    request: Request,
) -> dict[str, str]:

    settings = request.app.state.settings

    return {
        "status": "ok",
        "service": settings.service_name,
        "version": settings.service_version,
    }


@router.get(
    "/ready",
    summary="AI service readiness check",
)
async def readiness(
    request: Request,
):

    settings = request.app.state.settings

    auth_ready = bool(
        settings.service_api_key
    )

    provider_ready = bool(
        settings.nvidia_api_key
    )

    ready = (
        auth_ready
        and provider_ready
    )

    body = {
        "status": (
            "ready"
            if ready
            else "not_ready"
        ),
        "service": settings.service_name,
        "version": settings.service_version,
    }

    if not ready:
        body["reason"] = (
            "Required service configuration "
            "is missing."
        )

        return JSONResponse(
            status_code=503,
            content=body,
        )

    return body