# ai/app/services/extraction.py

import logging
import math
import re
from datetime import datetime
from typing import Any, Type
from pydantic import BaseModel, ValidationError
from app.core.config import Settings
from app.providers.nvidia import NVIDIAProvider, NVIDIAProviderError
from app.schemas.extraction.certificate_of_analysis import CertificateOfAnalysisExtraction
from app.schemas.extraction.cto import CTOExtraction
from app.schemas.extraction.gst import GSTExtraction
from app.schemas.extraction.lab_report import LabReportExtraction
from app.services.document import DocumentService
from app.services.pdf import PDFProcessingError, PDFService
from app.utils.json import JSONExtractionError, parse_model_json

logger = logging.getLogger(__name__)


class ExtractionError(Exception):
    """Safe extraction-service exception."""

    def __init__(
        self,
        message: str,
        status_code: int = 502,
        code: str = "DOCUMENT_EXTRACTION_FAILED",
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code

SCHEMA_MAP: dict[str, Type[BaseModel]] = {
    "cto": CTOExtraction,
    "gst_certificate": GSTExtraction,
    "lab_report": LabReportExtraction,
    "certificate_of_analysis": CertificateOfAnalysisExtraction,
}

SYSTEM_PROMPT = """
You are the ReLeaf document extraction engine.

Your job is ONLY to extract information that is visibly
present in the supplied document pages.

The supplied images may contain MULTIPLE PAGES of the SAME
document.

You are processing one batch of pages from a larger document. Extract ONLY information visible in the supplied pages. Do not assume information exists on pages that are not supplied
in this batch.
Use null when a requested value is not visible in this batch. Do not invent or infer values.

You MUST inspect EVERY supplied page before producing the
final JSON.

Rules:

1. Never invent information.
2. Never guess missing values.
3. Use null when a field cannot be reliably extracted.
4. Preserve numbers exactly when possible.
5. Do not perform business approval or verification.
6. Do not decide whether a document is legally valid.
7. Do not add fields outside the supplied JSON schema.
8. Use the EXACT JSON property names requested by the
   document-specific prompt.
9. Never use document labels as JSON property names.
10. Dates should preferably use ISO format YYYY-MM-DD.
11. If a date is printed in another format, preserve the
    actual date accurately.
12. If information is present on any supplied page, extract
    it even if it is not present on the first page.
13. If the same field appears on multiple pages, prefer the
    clearest and most specific printed value.
14. If conflicting values are found, use the clearest value
    and explain the conflict in extraction_notes when
    appropriate.
15. Do not calculate or infer missing information.
16. Do not convert units.
17. Do not perform external verification.
18. Do not add explanations outside the JSON object.
19. Output JSON only.
"""

PROMPT_MAP = {
    "cto": """
Extract ONLY the information required by the ReLeaf platform
from this Consent to Operate (CTO) document.

IMPORTANT:

The supplied images may contain multiple pages.

ALL supplied pages belong to the SAME CTO document.

You MUST inspect EVERY supplied page before producing the
final JSON.

Do NOT extract unrelated information simply because it is
visible in the document.

Return JSON using EXACTLY these property names:

{
    "consent_number": null,
    "company_name": null,
    "issue_date": null,
    "valid_from": null,
    "valid_until": null,
    "issuing_spcb": null,
    "issuing_state": null,
    "pollution_category": null,
    "authorized_activity_description": null,
    "discharge_limit": {
        "parameter": null,
        "value": null,
        "unit": null
    },
    "effluent_volume": {
        "value": null,
        "unit": null
    },
    "hazardous_waste_authorization_present": null,
    "extraction_notes": null
}

IMPORTANT OUTPUT RULES:

1. Use ONLY the property names listed above.
2. Do NOT add additional properties.
3. Do NOT use the original CTO document labels as JSON
   property names.
4. Use null when a requested value is not clearly visible
   anywhere in the supplied pages.
5. Search ALL supplied pages before deciding that a field
   is null.
6. "Consent Number", "Consent No.", "UAN", or equivalent
   consent identifier maps to "consent_number".
7. The legal/registered unit or company name maps to
   "company_name".
8. The certificate/order issue date maps to "issue_date".
9. The validity start date maps to "valid_from".
10. The validity end date maps to "valid_until".
11. The Pollution Control Board / SPCB issuing the consent
    maps to "issuing_spcb".
12. The state of the issuing SPCB maps to "issuing_state".
13. The official pollution classification such as RED,
    ORANGE, GREEN, or WHITE maps to "pollution_category".
14. The authorized industrial activity, operation,
    treatment, recovery, recycling, manufacturing, or
    processing activity maps to
    "authorized_activity_description".
15. Extract the relevant CTO discharge/effluent limit that
    is useful as the ReLeaf compliance baseline.
16. "discharge_limit.value" MUST contain ONLY a numeric value.
17. "discharge_limit.unit" MUST contain ONLY the unit.
18. The "parameter" inside discharge_limit must identify
    what the limit actually applies to.
19. Do NOT place unrelated values into discharge_limit.
20. If multiple discharge limits are present, choose the
    limit most directly relevant to ReLeaf's nitrogen
    compliance baseline.
21. Do NOT invent a discharge limit if it is not clearly
    present.
22. Extract the consented effluent/wastewater quantity or
    volume if explicitly stated.
23. "effluent_volume.value" MUST contain ONLY a numeric value.
24. "effluent_volume.unit" MUST contain ONLY the unit.
25. Do NOT confuse an effluent concentration limit with
    effluent volume.
26. Do NOT calculate values.
27. Do NOT convert units.
28. Do NOT infer missing values.
29. If two pages contain different values for the same field,
    prefer the clearest and most specific value.
30. If a conflict is important, briefly mention it in
    extraction_notes.
31. extraction_notes must contain ONLY a short note about
    extraction uncertainty or conflict.
32. Output JSON only.

Before producing the JSON, inspect EVERY supplied page.
""",
    "gst_certificate": """
Extract the important fields from this GST certificate.

IMPORTANT:

The supplied images may contain multiple pages of the same
GST document.

Inspect EVERY supplied page before producing the final JSON.

Return JSON using EXACTLY these property names:

{
    "gstin": null,
    "legal_business_name": null,
    "trade_name": null,
    "registration_date": null,
    "registration_status": null,
    "constitution_of_business": null,
    "principal_place_of_business": null,
    "state": null,
    "extraction_notes": null
}

IMPORTANT OUTPUT RULES:

1. Use ONLY the property names listed above.
2. Do NOT use document labels as JSON property names.
3. Do NOT add additional properties.
4. Use null when a requested value is not clearly visible.
5. Search ALL supplied pages.
6. GSTIN maps to "gstin".
7. Legal Name maps to "legal_business_name".
8. Trade Name maps to "trade_name".
9. Registration date maps to "registration_date".
10. Registration status maps to "registration_status".
11. Constitution of Business maps to
    "constitution_of_business".
12. Principal place of business maps to
    "principal_place_of_business".
13. State maps to "state".
14. Do not invent missing values.
15. Output JSON only.
""",
    "lab_report": """
Extract the important information from this laboratory
report.

IMPORTANT:

The supplied images may contain multiple pages of the same
laboratory report.

Inspect EVERY supplied page before producing the final JSON.

Return JSON using EXACTLY these property names:

{
    "report_number": null,
    "report_date": null,
    "laboratory_name": null,
    "sample_name": null,
    "sample_id": null,
    "sample_collection_date": null,
    "measurements": [],
    "conclusion": null,
    "extraction_notes": null
}

Each item in "measurements" MUST use EXACTLY:

{
    "parameter": "",
    "value": null,
    "unit": null,
    "method": null,
    "specification": null
}

IMPORTANT:

1. Inspect every supplied page.
2. Measurements from later pages MUST be included.
3. Do not use document labels as JSON property names.
4. Do not add additional properties.
5. Do not convert units.
6. Do not calculate values.
7. Do not infer missing values.
8. Output JSON only.
""",
    "certificate_of_analysis": """
Extract the important information from this Certificate
of Analysis.

IMPORTANT:

The supplied images may contain multiple pages of the same
certificate.

Inspect EVERY supplied page before producing the final JSON.

Return JSON using EXACTLY these property names:

{
    "certificate_number": null,
    "issue_date": null,
    "manufacturer_name": null,
    "product_name": null,
    "batch_number": null,
    "quantity": null,
    "quantity_unit": null,
    "parameters": [],
    "conclusion": null,
    "extraction_notes": null
}

Each item in "parameters" MUST use EXACTLY:

{
    "parameter": "",
    "value": null,
    "text_value": null,
    "unit": null,
    "specification": null
}

IMPORTANT:

1. Inspect every supplied page.
2. Parameters from later pages MUST be included.
3. Do not calculate values.
4. Do not convert units.
5. Do not infer missing values.
6. Do not add additional properties.
7. Output JSON only.
""",
}


def _normalize_date_value(value: Any) -> Any:
    if not isinstance(value, str):
        return value

    text = value.strip()

    if not text:
        return value

    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", text):
        return text

    supported_formats = (
        "%d/%m/%Y",
        "%d-%m-%Y",
        "%d.%m.%Y",
        "%d/%m/%y",
        "%d-%m-%y",
        "%d.%m.%y",
    )

    for date_format in supported_formats:
        try:
            parsed = datetime.strptime(text, date_format)
            return parsed.strftime("%Y-%m-%d")
        except ValueError:
            continue

    return value


def _normalize_dates(value: Any) -> Any:
    if isinstance(value, dict):
        return {key: _normalize_dates(item) for key, item in value.items()}

    if isinstance(value, list):
        return [_normalize_dates(item) for item in value]

    if isinstance(value, str):
        return _normalize_date_value(value)

    return value


def _normalize_numeric_value(value: Any) -> Any:
    if value is None:
        return None

    if isinstance(value, bool):
        return None

    if isinstance(value, int):
        return value

    if isinstance(value, float):
        if not math.isfinite(value):
            return None
        return value

    if not isinstance(value, str):
        return value

    text = value.strip()

    if not text:
        return None

    normalized_text = text.replace(",", "")

    match = re.search(
        r"[-+]?(?:\d+(?:\.\d*)?|\.\d+)",
        normalized_text,
    )

    if not match:
        return None

    try:
        number = float(match.group(0))
    except ValueError:
        return None

    if not math.isfinite(number):
        return None

    return number


def _normalize_cto_numeric_fields(value: Any) -> Any:
    if not isinstance(value, dict):
        return value

    normalized = dict(value)
    discharge_limit = normalized.get("discharge_limit")

    if isinstance(discharge_limit, dict):
        discharge_limit = dict(discharge_limit)

        if "value" in discharge_limit:
            discharge_limit["value"] = _normalize_numeric_value(
                discharge_limit["value"]
            )

        normalized["discharge_limit"] = discharge_limit

    effluent_volume = normalized.get("effluent_volume")

    if isinstance(effluent_volume, dict):
        effluent_volume = dict(effluent_volume)

        if "value" in effluent_volume:
            effluent_volume["value"] = _normalize_numeric_value(
                effluent_volume["value"]
            )

        normalized["effluent_volume"] = effluent_volume

    return normalized


def _is_missing(value: Any) -> bool:
    return value is None or value == "" or value == [] or value == {}


def _deduplicate_list(values: list[Any]) -> list[Any]:
    """
    Preserve original order while removing exact duplicates.

    Dict/list values are compared through deterministic JSON-like
    representations without changing their structure.
    """

    import json

    result: list[Any] = []
    seen: set[str] = set()

    for value in values:
        try:
            fingerprint = json.dumps(
                value,
                sort_keys=True,
                separators=(",", ":"),
                ensure_ascii=False,
            )
        except (TypeError, ValueError):
            fingerprint = repr(value)

        if fingerprint in seen:
            continue

        seen.add(fingerprint)
        result.append(value)

    return result


class ExtractionService:
    def __init__(
        self,
        settings: Settings,
        provider: NVIDIAProvider | None = None,
    ) -> None:
        self.settings = settings
        self.pdf_service = PDFService(settings)
        self.provider = provider or NVIDIAProvider(settings)
        self._owns_provider = provider is None

    async def extract(
        self,
        *,
        document_id: str,
        document_type: str,
        document_url: str,
    ) -> dict[str, Any]:
        try:
            DocumentService.validate_document_id(document_id)
            DocumentService.validate_document_type(document_type)
            DocumentService.validate_url(document_url)
        except ValueError as exc:
            raise ExtractionError(
                str(exc),
                status_code=400,
                code="INVALID_DOCUMENT_REQUEST",
            ) from exc

        schema = SCHEMA_MAP.get(document_type)

        if schema is None:
            raise ExtractionError(
                "No extraction schema configured.",
                status_code=400,
                code="NO_EXTRACTION_SCHEMA",
            )

        try:
            images, page_count = await self.pdf_service.prepare_document(
                document_url
            )
        except PDFProcessingError as exc:
            raise ExtractionError(str(exc)) from exc

        if not images:
            raise ExtractionError("Document contains no readable pages.")

        if page_count != len(images):
            raise ExtractionError("PDF page processing was incomplete.")

        json_schema = schema.model_json_schema()
        prompt = PROMPT_MAP.get(document_type)

        if prompt is None:
            raise ExtractionError("No extraction prompt configured.")

        pages_per_request = max(
            1,
            min(
                self.settings.pdf_pages_per_ai_request,
                4,
            ),
        )

        max_ai_requests = max(
            1,
            min(
                self.settings.pdf_max_ai_requests,
                25,
            ),
        )

        batches = [
            images[start : start + pages_per_request]
            for start in range(
                0,
                len(images),
                pages_per_request,
            )
        ]

        if not batches:
            raise ExtractionError("Document contains no processable pages.")

        if len(batches) > max_ai_requests:
            raise ExtractionError(
                "Document requires too many AI extraction requests."
            )

        extracted_results: list[dict[str, Any]] = []

        for batch_index, batch_images in enumerate(batches, start=1):
            first_page = (batch_index - 1) * pages_per_request + 1
            last_page = min(
                first_page + len(batch_images) - 1,
                page_count,
            )

            logger.info(
                "Processing document=%s type=%s pages=%s-%s batch=%s/%s",
                document_id,
                document_type,
                first_page,
                last_page,
                batch_index,
                len(batches),
            )

            try:
                raw_result = await self.provider.extract(
                    images=batch_images,
                    system_prompt=SYSTEM_PROMPT,
                    user_prompt=prompt,
                    json_schema=json_schema,
                )
            except NVIDIAProviderError as exc:
                logger.warning(
                    "AI provider failed document=%s batch=%s/%s",
                    document_id,
                    batch_index,
                    len(batches),
                )
                raise ExtractionError(str(exc)) from exc

            try:
                parsed = parse_model_json(raw_result)
            except JSONExtractionError as exc:
                logger.warning(
                    "AI returned invalid structured output document=%s batch=%s/%s",
                    document_id,
                    batch_index,
                    len(batches),
                )
                raise ExtractionError(
                    "AI returned invalid structured output."
                ) from exc

            if not isinstance(parsed, dict):
                raise ExtractionError(
                    "AI returned structured output but the root value was not an object."
                )

            extracted_results.append(parsed)

        merged = self._merge_extraction_results(extracted_results)
        normalized = _normalize_dates(merged)

        if document_type == "cto":
            normalized = _normalize_cto_numeric_fields(normalized)

        try:
            validated = schema.model_validate(normalized)
        except ValidationError as exc:
            logger.warning(
                "AI extraction schema validation failed document=%s type=%s",
                document_id,
                document_type,
            )
            logger.debug("AI schema validation details: %s", exc)
            raise ExtractionError(
                "AI extraction did not match the required schema."
            ) from exc

        return {
            "status": "completed",
            "documentId": document_id,
            "documentType": document_type,
            "model": self.settings.nvidia_model,
            "fields": validated.model_dump(mode="json"),
            "pageCount": page_count,
        }

    @classmethod
    def _merge_extraction_results(
        cls,
        results: list[dict[str, Any]],
    ) -> dict[str, Any]:
        """
        Merge extraction results from multiple AI batches.

        Rules:

        1. Preserve the first meaningful scalar value.
        2. Later non-null values fill missing values.
        3. Dictionaries are recursively merged.
        4. Lists are concatenated.
        5. Exact duplicate list entries are removed.
        6. Ordering is preserved.
        """

        if not results:
            return {}

        merged: dict[str, Any] = {}

        for result in results:
            if not isinstance(result, dict):
                continue

            for key, value in result.items():
                if key not in merged:
                    if isinstance(value, list):
                        merged[key] = cls._deduplicate_list(value)
                    else:
                        merged[key] = value
                    continue

                existing = merged[key]

                if (
                    isinstance(existing, list)
                    and isinstance(value, list)
                ):
                    merged[key] = cls._deduplicate_list(existing + value)
                    continue

                if (
                    isinstance(existing, dict)
                    and isinstance(value, dict)
                ):
                    merged[key] = cls._merge_extraction_results(
                        [existing, value]
                    )
                    continue

                if _is_missing(existing) and not _is_missing(value):
                    merged[key] = value

        return merged

    async def close(self) -> None:
        """
        Close the provider only if this service owns it.
        """

        if not self._owns_provider:
            return

        await self.provider.close()