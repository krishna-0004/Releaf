# ai/app/core/logging.py

import logging
import logging.config


def configure_logging(level: str = "INFO") -> None:
    """
    Configure application logging.

    Logs are intentionally kept simple at this stage.
    Sensitive request data, prompts, API keys, and AI responses
    must not be logged by default.
    """

    normalized_level = level.upper()

    if normalized_level not in {
        "DEBUG",
        "INFO",
        "WARNING",
        "ERROR",
        "CRITICAL",
    }:
        normalized_level = "INFO"

    logging.config.dictConfig(
        {
            "version": 1,
            "disable_existing_loggers": False,
            "formatters": {
                "default": {
                    "format": (
                        "%(asctime)s | "
                        "%(levelname)s | "
                        "%(name)s | "
                        "%(message)s"
                    ),
                },
            },
            "handlers": {
                "default": {
                    "class": "logging.StreamHandler",
                    "formatter": "default",
                    "stream": "ext://sys.stdout",
                },
            },
            "root": {
                "level": normalized_level,
                "handlers": ["default"],
            },
        }
    )