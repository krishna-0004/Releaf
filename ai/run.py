# ai/run.py
import os
import uvicorn


def main() -> None:
    host = os.getenv("AI_HOST", "0.0.0.0").strip() or "0.0.0.0"

    try:
        port = int(os.getenv("AI_PORT", "8000"))
    except ValueError:
        port = 8000

    port = max(1, min(port, 65535))

    uvicorn.run(
        "app.main:app",
        host=host,
        port=port,
    )


if __name__ == "__main__":
    main()