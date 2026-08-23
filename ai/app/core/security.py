# app/core/security.py

import secrets

from fastapi import HTTPException, Request, status

def require_ai_service_auth(request: Request) -> None:
    settings = request.app.state.settings
    configured_key = settings.service_api_key
    header_name = settings.service_auth_header

    if not configured_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "AI_SERVICE_AUTH_NOT_CONFIGURED",
                "message": "AI service authentication is not configured.",
            },
        )

    supplied_key = request.headers.get(header_name, "").strip()

    if not supplied_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "AI_SERVICE_AUTH_REQUIRED",
                "message": "Authentication is required.",
            },
            headers={
                "WWW-Authenticate": "ApiKey",
            },
        )

    if not secrets.compare_digest(
        supplied_key,
        configured_key,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "AI_SERVICE_AUTH_INVALID",
                "message": "Authentication failed.",
            },
            headers={
                "WWW-Authenticate": "ApiKey",
            },
        )