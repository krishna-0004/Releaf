# ai/app/api/health.py
from fastapi import APIRouter, Request

router = APIRouter(
    tags=["Health"],
)


@router.get(
    "/health",
    summary="Health check",
)
async def health(request: Request) -> dict[str, str]:
    """
    Basic process health check.

    This endpoint confirms that the AI service process is running.
    It does not perform external dependency checks.
    """

    settings = request.app.state.settings

    return {
        "status": "ok",
        "service": settings.service_name,
        "version": settings.service_version,
    }


@router.get(
    "/ready",
    summary="Readiness check",
)
async def readiness(request: Request) -> dict[str, str]:
    """
    Readiness check.

    At this stage the AI service has no external dependencies that
    need to be checked before accepting requests.

    Future steps can extend this check when real AI providers or
    other required dependencies are introduced.
    """

    settings = request.app.state.settings

    return {
        "status": "ready",
        "service": settings.service_name,
        "version": settings.service_version,
    }