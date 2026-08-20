# app/utils/json.py

import json
import re
from typing import Any


class JSONExtractionError(Exception):
    """Raised when AI output cannot be parsed as a JSON object."""


_CODE_FENCE_PATTERN = re.compile(r"```(?:json)?\s*", flags=re.IGNORECASE)


def _try_parse_object(value: str) -> dict[str, Any] | None:
    try:
        parsed = json.loads(value)
    except json.JSONDecodeError:
        return None

    if isinstance(parsed, dict):
        return parsed

    return None


def _remove_code_fences(value: str) -> str:
    cleaned = _CODE_FENCE_PATTERN.sub("", value)
    cleaned = cleaned.replace("```", "")
    return cleaned.strip()


def _find_balanced_json_object(
    text: str,
) -> dict[str, Any] | None:
    start = text.find("{")

    if start == -1:
        return None

    depth = 0
    in_string = False
    escaped = False

    for index in range(start, len(text)):
        char = text[index]

        if in_string:
            if escaped:
                escaped = False
                continue

            if char == "\\":
                escaped = True
                continue

            if char == '"':
                in_string = False

            continue

        if char == '"':
            in_string = True
            continue

        if char == "{":
            depth += 1
        elif char == "}":
            depth -= 1

            if depth < 0:
                return None

            if depth == 0:
                candidate = text[start : index + 1]
                parsed = _try_parse_object(candidate)

                if parsed is not None:
                    return parsed

                return None

    return None


def parse_model_json(
    value: str,
) -> dict[str, Any]:
    """
    Parse JSON returned by the vision model.

    Accepted forms:

    1. Direct JSON object.
    2. Markdown JSON code fence.
    3. JSON object surrounded by harmless text.

    The function intentionally does not attempt to repair
    malformed JSON. Repairing AI output can silently change
    extracted document data.
    """

    if not isinstance(value, str):
        raise JSONExtractionError(
            "Model returned non-string output."
        )

    text = value.strip()

    if not text:
        raise JSONExtractionError(
            "Model returned empty output."
        )

    parsed = _try_parse_object(text)

    if parsed is not None:
        return parsed

    cleaned = _remove_code_fences(text)
    parsed = _try_parse_object(cleaned)

    if parsed is not None:
        return parsed

    parsed = _find_balanced_json_object(cleaned)

    if parsed is not None:
        return parsed

    raise JSONExtractionError(
        "Model output was not valid JSON."
    )