import asyncio
import logging

from openai import AsyncOpenAI

from app.core.config import get_settings


logging.basicConfig(level=logging.INFO)


async def main():
    settings = get_settings()

    print("\n========== NVIDIA CONFIG ==========")
    print(f"Base URL:      {settings.nvidia_base_url}")
    print(f"Primary Model: {settings.nvidia_primary_model}")
    print(f"Fallback Model:{settings.nvidia_fallback_model}")
    print(
        f"API Key:       {'CONFIGURED' if settings.nvidia_api_key else 'MISSING'}"
    )
    print("===================================\n")

    client = AsyncOpenAI(
        base_url=settings.nvidia_base_url,
        api_key=settings.nvidia_api_key,
        timeout=settings.nvidia_timeout_seconds,
        max_retries=0,
    )

    try:
        print("Sending test request to NVIDIA...\n")

        response = await client.chat.completions.create(
            model=settings.nvidia_primary_model,
            messages=[
                {
                    "role": "user",
                    "content": "Reply with exactly: NVIDIA_CONNECTION_OK",
                }
            ],
            temperature=0,
            max_tokens=50,
        )

        print("========== SUCCESS ==========")
        print(response.choices[0].message.content)
        print("=============================")

    except Exception as exc:
        print("\n========== ERROR ==========")
        print(f"Type: {type(exc).__name__}")
        print(f"Error: {exc}")

        status_code = getattr(exc, "status_code", None)

        if status_code:
            print(f"HTTP Status: {status_code}")

        response = getattr(exc, "response", None)

        if response is not None:
            try:
                print("Response body:")
                print(response.text)
            except Exception:
                pass

        print("===========================\n")

    finally:
        await client.close()


if __name__ == "__main__":
    asyncio.run(main())