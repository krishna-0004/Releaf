# ai/app/core/config.py
import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

AI_ROOT = Path(__file__).resolve().parents[2]
ENV_FILE = AI_ROOT / ".env"


def _get_environment() -> str:
    return (
        os.getenv(
            "AI_ENVIRONMENT",
            "development",
        )
        .strip()
        .lower()
    )


current_environment = _get_environment()

load_dotenv(
    dotenv_path=ENV_FILE,
    override=current_environment != "production",
)


def _get_bool(
    value: str | None,
    default: bool = False,
) -> bool:
    if value is None:
        return default

    return value.strip().lower() in {
        "1",
        "true",
        "yes",
        "on",
    }


def _get_int(
    value: str | None,
    default: int,
) -> int:
    try:
        return (
            int(value)
            if value is not None
            else default
        )
    except (
        TypeError,
        ValueError,
    ):
        return default


def _get_float(
    value: str | None,
    default: float,
) -> float:
    try:
        return (
            float(value)
            if value is not None
            else default
        )
    except (
        TypeError,
        ValueError,
    ):
        return default


def _get_csv(
    value: str | None,
) -> tuple[str, ...]:
    if not value:
        return ()

    return tuple(
        item.strip()
        for item in value.split(",")
        if item.strip()
    )


def _normalize_host(
    value: str,
) -> str:
    return (
        value.strip()
        .lower()
        .rstrip(".")
    )


@dataclass(
    frozen=True,
    slots=True,
)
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
    max_request_body_bytes: int
    max_concurrent_extractions: int
    ai_page_concurrency: int
    ai_cache_ttl_seconds: int
    ai_cache_max_entries: int

    service_auth_header: str
    service_api_key: str

    nvidia_api_key: str
    nvidia_base_url: str

    nvidia_primary_model: str
    nvidia_fallback_model: str

    nvidia_timeout_seconds: float
    nvidia_max_tokens: int
    nvidia_temperature: float
    nvidia_top_p: float

    nvidia_max_retries: int
    nvidia_retry_delay_seconds: float

    pdf_max_pages: int
    pdf_max_download_bytes: int
    pdf_download_timeout_seconds: float
    pdf_render_dpi: int
    pdf_image_quality: int
    pdf_pages_per_ai_request: int
    pdf_max_ai_requests: int

    allowed_document_hosts: tuple[str, ...]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    environment = _get_environment()

    cors_origins = _get_csv(
        os.getenv(
            "AI_CORS_ORIGINS",
            "",
        )
    )

    allowed_hosts = tuple(
        _normalize_host(host)
        for host in _get_csv(
            os.getenv(
                "AI_ALLOWED_DOCUMENT_HOSTS",
                "res.cloudinary.com",
            )
        )
    )

    render_dpi = max(
        72,
        min(
            _get_int(
                os.getenv(
                    "AI_PDF_RENDER_DPI"
                ),
                96,
            ),
            150,
        ),
    )

    image_quality = max(
        40,
        min(
            _get_int(
                os.getenv(
                    "AI_PDF_IMAGE_QUALITY"
                ),
                65,
            ),
            90,
        ),
    )

    return Settings(
        service_name=(
            os.getenv(
                "AI_SERVICE_NAME",
                "ReLeaf AI Service",
            )
            .strip()
            or "ReLeaf AI Service"
        ),

        service_version=(
            os.getenv(
                "AI_SERVICE_VERSION",
                "1.0.0",
            )
            .strip()
            or "1.0.0"
        ),

        environment=environment,

        host=(
            os.getenv(
                "AI_HOST",
                "0.0.0.0",
            )
            .strip()
            or "0.0.0.0"
        ),

        port=max(
            1,
            min(
                _get_int(
                    os.getenv(
                        "AI_PORT"
                    ),
                    8000,
                ),
                65535,
            ),
        ),

        log_level=(
            os.getenv(
                "AI_LOG_LEVEL",
                "INFO",
            )
            .strip()
            .upper()
            or "INFO"
        ),

        cors_enabled=_get_bool(
            os.getenv(
                "AI_CORS_ENABLED"
            ),
            False,
        ),

        cors_origins=cors_origins,

        request_id_header=(
            os.getenv(
                "AI_REQUEST_ID_HEADER",
                "X-Request-ID",
            )
            .strip()
            or "X-Request-ID"
        ),

        max_request_body_bytes=max(
            1024,
            min(
                _get_int(
                    os.getenv(
                        "AI_MAX_REQUEST_BODY_BYTES"
                    ),
                    1_048_576,
                ),
                10_000_000,
            ),
        ),

        max_concurrent_extractions=max(
            1,
            min(
                _get_int(
                    os.getenv(
                        "AI_MAX_CONCURRENT_EXTRACTIONS"
                    ),
                    2,
                ),
                8,
            ),
        ),

        ai_page_concurrency=max(
            1,
            min(
                _get_int(
                    os.getenv(
                        "AI_PAGE_CONCURRENCY"
                    ),
                    3,
                ),
                5,
            ),
        ),

        ai_cache_ttl_seconds=max(
            0,
            min(
                _get_int(
                    os.getenv(
                        "AI_CACHE_TTL_SECONDS"
                    ),
                    300,
                ),
                3600,
            ),
        ),

        ai_cache_max_entries=max(
            1,
            min(
                _get_int(
                    os.getenv(
                        "AI_CACHE_MAX_ENTRIES"
                    ),
                    128,
                ),
                1000,
            ),
        ),

        service_auth_header=(
            os.getenv(
                "AI_SERVICE_AUTH_HEADER",
                "X-AI-Service-Key",
            )
            .strip()
            or "X-AI-Service-Key"
        ),

        service_api_key=(
            os.getenv(
                "AI_SERVICE_API_KEY",
                "",
            )
            .strip()
        ),

        nvidia_api_key=(
            os.getenv(
                "NVIDIA_API_KEY",
                "",
            )
            .strip()
        ),

        nvidia_base_url=(
            os.getenv(
                "NVIDIA_BASE_URL",
                "https://integrate.api.nvidia.com/v1",
            )
            .strip()
            .rstrip("/")
        ),

        nvidia_primary_model=(
            os.getenv(
                "NVIDIA_PRIMARY_MODEL",
                "nvidia/nemotron-3.5-super-vl-120b-a12b",
            )
            .strip()
            or "nvidia/nemotron-3.5-super-vl-120b-a12b"
        ),

        nvidia_fallback_model=(
            os.getenv(
                "NVIDIA_FALLBACK_MODEL",
                "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
            )
            .strip()
            or "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning"
        ),

        nvidia_timeout_seconds=max(
            10.0,
            min(
                _get_float(
                    os.getenv(
                        "NVIDIA_TIMEOUT_SECONDS"
                    ),
                    30.0,
                ),
                120.0,
            ),
        ),

        nvidia_max_tokens=max(
            256,
            min(
                _get_int(
                    os.getenv(
                        "NVIDIA_MAX_TOKENS"
                    ),
                    2000,
                ),
                4000,
            ),
        ),

        nvidia_temperature=max(
            0.0,
            min(
                _get_float(
                    os.getenv(
                        "NVIDIA_TEMPERATURE"
                    ),
                    0.0,
                ),
                2.0,
            ),
        ),

        nvidia_top_p=max(
            0.1,
            min(
                _get_float(
                    os.getenv(
                        "NVIDIA_TOP_P"
                    ),
                    1.0,
                ),
                1.0,
            ),
        ),

        nvidia_max_retries=max(
            0,
            min(
                _get_int(
                    os.getenv(
                        "NVIDIA_MAX_RETRIES"
                    ),
                    2,
                ),
                3,
            ),
        ),

        nvidia_retry_delay_seconds=max(
            0.2,
            min(
                _get_float(
                    os.getenv(
                        "NVIDIA_RETRY_DELAY_SECONDS"
                    ),
                    0.75,
                ),
                5.0,
            ),
        ),

        pdf_max_pages=max(
            1,
            min(
                _get_int(
                    os.getenv(
                        "AI_PDF_MAX_PAGES"
                    ),
                    5,
                ),
                20,
            ),
        ),

        pdf_max_download_bytes=max(
            1_048_576,
            min(
                _get_int(
                    os.getenv(
                        "AI_PDF_MAX_DOWNLOAD_BYTES"
                    ),
                    10_485_760,
                ),
                50_000_000,
            ),
        ),

        pdf_download_timeout_seconds=max(
            5.0,
            min(
                _get_float(
                    os.getenv(
                        "AI_PDF_DOWNLOAD_TIMEOUT_SECONDS"
                    ),
                    15.0,
                ),
                60.0,
            ),
        ),

        pdf_render_dpi=render_dpi,

        pdf_image_quality=image_quality,

        pdf_pages_per_ai_request=max(
            1,
            min(
                _get_int(
                    os.getenv(
                        "AI_PDF_PAGES_PER_AI_REQUEST"
                    ),
                    3,
                ),
                5,
            ),
        ),

        pdf_max_ai_requests=max(
            1,
            min(
                _get_int(
                    os.getenv(
                        "AI_PDF_MAX_AI_REQUESTS"
                    ),
                    5,
                ),
                20,
            ),
        ),

        allowed_document_hosts=allowed_hosts,
    )