# ai/app/core/config.py

import os
from dataclasses import dataclass
from functools import lru_cache

def _get_bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default

    return value.strip().lower() in {
        "1",
        "true",
        "yes",
        "on",
    }

@dataclass(frozen=True, slots=True)
class Settings:
    service_name: str
    service_version: str
    environment: str

    host: str
    port: int

    log_level: str
    cors_enabled: bool
    cors_origins: tuple[str, ...]

    request_id_header: str


@lru_cache
def get_settings() -> Settings:
    environment = os.getenv("AI_ENVIRONMENT", "development").strip().lower()

    cors_origins_raw = os.getenv("AI_CORS_ORIGINS", "").strip()

    if cors_origins_raw:
        cors_origins = tuple(
            origin.strip()
            for origin in cors_origins_raw.split(",")
            if origin.strip()
        )
    else:
        cors_origins = ()

    return Settings(
        service_name=os.getenv(
            "AI_SERVICE_NAME",
            "Releaf AI Service",
        ).strip(),

        service_version=os.getenv(
            "AI_SERVICE_VERSION",
            "0.1.0",
        ).strip(),

        environment=environment,

        host=os.getenv(
            "AI_HOST",
            "0.0.0.0",
        ).strip(),

        port=int(
            os.getenv(
                "AI_PORT",
                "8000",
            )
        ),

        log_level=os.getenv(
            "AI_LOG_LEVEL",
            "INFO",
        ).strip().upper(),

        cors_enabled=_get_bool(
            os.getenv("AI_CORS_ENABLED"),
            default=False,
        ),

        cors_origins=cors_origins,

        request_id_header=os.getenv(
            "AI_REQUEST_ID_HEADER",
            "X-Request-ID",
        ).strip(),
    )