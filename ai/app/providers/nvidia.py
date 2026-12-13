# ai/app/providers/nvidia.py
import asyncio
import base64
import json
import logging
import random
import time
from typing import Any

from openai import (
    APIConnectionError,
    APIStatusError,
    APITimeoutError,
    AsyncOpenAI,
    BadRequestError,
    InternalServerError,
    RateLimitError,
)

from app.core.config import Settings


logger = logging.getLogger(__name__)


class NVIDIAProviderError(Exception):
    pass


class NVIDIAProvider:
    def __init__(
        self,
        settings: Settings,
    ) -> None:
        if not settings.nvidia_api_key:
            raise NVIDIAProviderError(
                "NVIDIA API key is not configured."
            )

        self.settings = settings

        self.client = AsyncOpenAI(
            base_url=settings.nvidia_base_url,
            api_key=settings.nvidia_api_key,
            timeout=float(
                settings.nvidia_timeout_seconds
            ),
            max_retries=0,
        )

        self._closed = False

        logger.info(
            "NVIDIA provider initialized "
            "primary=%s fallback=%s",
            settings.nvidia_primary_model,
            settings.nvidia_fallback_model,
        )

    @staticmethod
    def image_to_data_url(
        image_bytes: bytes,
        mime_type: str = "image/jpeg",
    ) -> str:
        if not image_bytes:
            raise NVIDIAProviderError(
                "Document page is empty."
            )

        encoded = base64.b64encode(
            image_bytes
        ).decode("ascii")

        return (
            f"data:{mime_type};base64,{encoded}"
        )

    @staticmethod
    def _extract_json_object(
        value: str,
    ) -> dict[str, Any] | None:
        if not isinstance(value, str):
            return None

        text = value.strip()

        if not text:
            return None

        try:
            parsed = json.loads(text)

            if isinstance(parsed, dict):
                return parsed

        except json.JSONDecodeError:
            pass

        cleaned = (
            text
            .replace("```json", "")
            .replace("```JSON", "")
            .replace("```", "")
            .strip()
        )

        try:
            parsed = json.loads(cleaned)

            if isinstance(parsed, dict):
                return parsed

        except json.JSONDecodeError:
            pass

        decoder = json.JSONDecoder()

        for index, character in enumerate(cleaned):
            if character != "{":
                continue

            try:
                parsed, _ = decoder.raw_decode(
                    cleaned[index:]
                )

                if isinstance(parsed, dict):
                    return parsed

            except json.JSONDecodeError:
                continue

        return None

    @classmethod
    def _clean_json(
        cls,
        content: str,
    ) -> str:
        parsed = cls._extract_json_object(
            content
        )

        if parsed is None:
            raise NVIDIAProviderError(
                "NVIDIA returned invalid JSON."
            )

        return json.dumps(
            parsed,
            ensure_ascii=False,
            separators=(",", ":"),
        )

    def _retry_delay(
        self,
        attempt: int,
    ) -> float:
        base = float(
            self.settings.nvidia_retry_delay_seconds
        )

        delay = min(
            base * (2 ** (attempt - 1)),
            5.0,
        )

        return (
            delay
            + random.uniform(
                0.0,
                min(0.25, delay * 0.1),
            )
        )

    @staticmethod
    def _is_retryable_error(
        exc: Exception,
    ) -> bool:
        if isinstance(exc, APIStatusError):
            status_code = getattr(exc, "status_code", None)
            if status_code in {408, 429} or (
                isinstance(status_code, int) and status_code >= 500
            ):
                return True
            return False

        return isinstance(
            exc,
            (
                APIConnectionError,
                APITimeoutError,
                TimeoutError,
                asyncio.TimeoutError,
                RateLimitError,
                InternalServerError,
            ),
        )

    @staticmethod
    def _get_status_code(
        exc: Exception,
    ) -> int | None:
        status_code = getattr(
            exc,
            "status_code",
            None,
        )

        if isinstance(status_code, int):
            return status_code

        return None

    @staticmethod
    def _json_instruction(
        json_schema: dict[str, Any] | None,
    ) -> str:
        fields: list[str] = []

        if json_schema:
            properties = json_schema.get(
                "properties",
                {},
            )

            if isinstance(properties, dict):
                fields = list(
                    properties.keys()
                )

        instruction = (
            "Return exactly one valid JSON object. "
            "Do not include reasoning. "
            "Do not include explanations. "
            "Do not use markdown. "
            "Do not include text before or after JSON. "
            "Do not invent information. "
            "Use null for unavailable single values. "
            "Use [] for unavailable list values."
        )

        if fields:
            instruction += (
                "\nRequired top-level fields: "
                + ", ".join(fields)
            )

        return instruction

    async def extract(
        self,
        *,
        model: str,
        images: list[bytes],
        system_prompt: str,
        user_prompt: str,
        json_schema: dict[str, Any] | None = None,
    ) -> str:
        if self._closed:
            raise NVIDIAProviderError(
                "NVIDIA provider is closed."
            )

        if not images:
            raise NVIDIAProviderError(
                "No document pages were provided."
            )

        content: list[dict[str, Any]] = []

        for image_bytes in images:
            content.append(
                {
                    "type": "image_url",
                    "image_url": {
                        "url": (
                            self.image_to_data_url(
                                image_bytes
                            )
                        ),
                    },
                }
            )

        content.append(
            {
                "type": "text",
                "text": (
                    f"{user_prompt}\n\n"
                    f"{self._json_instruction(json_schema)}"
                ),
            }
        )

        messages = [
            {
                "role": "system",
                "content": system_prompt,
            },
            {
                "role": "user",
                "content": content,
            },
        ]

        kwargs: dict[str, Any] = {
            "model": model,
            "messages": messages,
            "temperature": float(
                self.settings.nvidia_temperature
            ),
            "top_p": float(
                self.settings.nvidia_top_p
            ),
            "max_tokens": int(
                self.settings.nvidia_max_tokens
            ),
            "stream": False,
        }

        attempts = (
            int(
                self.settings.nvidia_max_retries
            )
            + 1
        )

        last_exception: Exception | None = None

        started = time.perf_counter()

        for attempt in range(
            1,
            attempts + 1,
        ):
            try:
                logger.info(
                    "AI request started "
                    "model=%s pages=%d attempt=%d/%d",
                    model,
                    len(images),
                    attempt,
                    attempts,
                )

                response = await asyncio.wait_for(
                    self.client.chat.completions.create(
                        **kwargs
                    ),
                    timeout=float(
                        self.settings
                        .nvidia_timeout_seconds
                    ),
                )

                if not response.choices:
                    raise NVIDIAProviderError(
                        "NVIDIA returned an empty response."
                    )

                content_value = (
                    response.choices[0]
                    .message
                    .content
                )

                if (
                    not isinstance(
                        content_value,
                        str,
                    )
                    or not content_value.strip()
                ):
                    raise NVIDIAProviderError(
                        "NVIDIA returned empty content."
                    )

                try:
                    result = self._clean_json(
                        content_value
                    )

                except NVIDIAProviderError:
                    logger.warning(
                        "AI returned non-JSON content "
                        "model=%s length=%d",
                        model,
                        len(content_value),
                    )

                    raise

                logger.info(
                    "AI request completed "
                    "model=%s pages=%d duration=%.2fs",
                    model,
                    len(images),
                    time.perf_counter()
                    - started,
                )

                return result

            except BadRequestError as exc:
                status_code = self._get_status_code(
                    exc
                )

                logger.warning(
                    "AI request rejected "
                    "model=%s status=%s error=%s",
                    model,
                    status_code,
                    str(exc),
                )

                raise NVIDIAProviderError(
                    "NVIDIA rejected the extraction request."
                ) from exc

            except NVIDIAProviderError:
                raise

            except Exception as exc:
                last_exception = exc

                status_code = self._get_status_code(
                    exc
                )

                logger.warning(
                    "AI request failed "
                    "model=%s attempt=%d/%d "
                    "status=%s error=%s",
                    model,
                    attempt,
                    attempts,
                    status_code,
                    type(exc).__name__,
                )

                if (
                    not self._is_retryable_error(exc)
                    or attempt >= attempts
                ):
                    break

                delay = self._retry_delay(
                    attempt
                )

                logger.info(
                    "AI retry scheduled "
                    "model=%s attempt=%d "
                    "delay=%.2fs",
                    model,
                    attempt + 1,
                    delay,
                )

                await asyncio.sleep(delay)

        logger.warning(
            "AI request failed permanently "
            "model=%s error=%s duration=%.2fs",
            model,
            (
                type(last_exception).__name__
                if last_exception
                else "UnknownError"
            ),
            time.perf_counter() - started,
        )

        raise NVIDIAProviderError(
            "NVIDIA extraction request failed."
        ) from last_exception

    async def close(self) -> None:
        if self._closed:
            return

        self._closed = True

        await self.client.close()