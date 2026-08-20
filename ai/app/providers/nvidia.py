# app/providers/nvidia.py

import asyncio
import logging
import random
from typing import Any

from openai import (
    AsyncOpenAI,
    APIConnectionError,
    APITimeoutError,
    RateLimitError,
)

from app.core.config import Settings

logger = logging.getLogger(__name__)


class NVIDIAProviderError(Exception):
    """Safe provider-level exception."""


class NVIDIAProvider:
    """
    NVIDIA/OpenAI-compatible vision provider.

    Responsibilities:

    - Maintain one reusable async client.
    - Convert rendered document pages into data URLs.
    - Send structured vision extraction requests.
    - Retry only transient provider/network failures.
    - Never expose provider secrets in logs.
    """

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
            timeout=settings.nvidia_timeout_seconds,
            max_retries=0,
        )
        self._closed = False

    @staticmethod
    def image_to_data_url(
        image_bytes: bytes,
        mime_type: str = "image/jpeg",
    ) -> str:
        import base64

        if not image_bytes:
            raise NVIDIAProviderError(
                "Document page is empty."
            )

        encoded = base64.b64encode(image_bytes).decode("ascii")

        return f"data:{mime_type};base64,{encoded}"

    def _retry_delay(
        self,
        attempt: int,
    ) -> float:
        """
        Exponential backoff with small jitter.

        attempt=0 -> base delay
        attempt=1 -> 2x
        attempt=2 -> 4x
        """

        base = self.settings.nvidia_retry_delay_seconds
        exponential = base * (2 ** attempt)
        capped = min(exponential, 30.0)
        jitter = random.uniform(
            0.0,
            min(1.0, capped * 0.25),
        )

        return capped + jitter

    @staticmethod
    def _is_retryable_error(
        exc: Exception,
    ) -> bool:
        """
        Retry only failures that are normally transient.

        Do NOT retry:

        - authentication errors
        - invalid requests
        - malformed payloads
        - model/configuration errors
        """

        return isinstance(
            exc,
            (
                APIConnectionError,
                APITimeoutError,
                RateLimitError,
            ),
        )

    async def extract(
        self,
        *,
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
                        "url": self.image_to_data_url(image_bytes),
                    },
                }
            )

        content.append(
            {
                "type": "text",
                "text": user_prompt,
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
            "model": self.settings.nvidia_model,
            "messages": messages,
            "temperature": self.settings.nvidia_temperature,
            "top_p": self.settings.nvidia_top_p,
            "max_tokens": self.settings.nvidia_max_tokens,
            "stream": False,
        }

        if (
            self.settings.nvidia_guided_json_enabled
            and json_schema
        ):
            kwargs["response_format"] = {
                "type": "json_object",
            }

        attempts = self.settings.nvidia_max_retries + 1
        last_exception: Exception | None = None

        for attempt in range(attempts):
            try:
                response = await self.client.chat.completions.create(
                    **kwargs
                )

                if not response.choices:
                    raise NVIDIAProviderError(
                        "NVIDIA returned no choices."
                    )

                message = response.choices[0].message
                result = message.content

                if not isinstance(result, str):
                    raise NVIDIAProviderError(
                        "NVIDIA returned an invalid response."
                    )

                result = result.strip()

                if not result:
                    raise NVIDIAProviderError(
                        "NVIDIA returned an empty response."
                    )

                return result

            except NVIDIAProviderError:
                raise

            except Exception as exc:
                last_exception = exc
                retryable = self._is_retryable_error(exc)

                logger.warning(
                    "NVIDIA request failed attempt=%d/%d retryable=%s",
                    attempt + 1,
                    attempts,
                    retryable,
                )

                if (
                    not retryable
                    or attempt >= attempts - 1
                ):
                    break

                delay = self._retry_delay(attempt)
                await asyncio.sleep(delay)

        logger.error(
            "NVIDIA extraction request failed after %d attempt(s).",
            attempts,
        )

        raise NVIDIAProviderError(
            "NVIDIA extraction request failed."
        ) from last_exception

    async def close(self) -> None:
        if self._closed:
            return

        self._closed = True

        try:
            await self.client.close()
        except Exception:
            logger.warning(
                "Failed to close NVIDIA client cleanly."
            )