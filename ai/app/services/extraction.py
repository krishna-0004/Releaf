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


def _is_missing(value: Any) -> bool:
    if value is None:
        return True
    if isinstance(value, str):
        return not value.strip()
    if isinstance(value, list):
        return len(value) == 0
    if isinstance(value, dict):
        return len(value) == 0
    return False


def _normalize_dates(value: Any) -> Any:
    if isinstance(value, list):
        return [_normalize_dates(item) for item in value]

    if not isinstance(value, dict):
        return value

    normalized: dict[str, Any] = {}

    for key, item in value.items():
        if item is None:
            normalized[key] = None
            continue

        if (
            isinstance(item, str)
            and (
                key.endswith("_date")
                or key in {
                    "report_date",
                    "sample_collection_date",
                    "sample_date",
                    "issue_date",
                    "registration_date",
                }
            )
        ):
            normalized[key] = _normalize_date_value(item)
            continue

        normalized[key] = _normalize_dates(item)

    return normalized


def _normalize_date_value(value: str) -> str | None:
    value = value.strip()

    if not value:
        return None

    date_formats = (
        "%Y-%m-%d",
        "%d-%m-%Y",
        "%d/%m/%Y",
        "%d.%m.%Y",
        "%Y/%m/%d",
        "%d %b %Y",
        "%d %B %Y",
        "%b %d, %Y",
        "%B %d, %Y",
    )

    for date_format in date_formats:
        try:
            return datetime.strptime(
                value,
                date_format,
            ).date().isoformat()
        except ValueError:
            continue

    try:
        return datetime.fromisoformat(
            value.replace("Z", "+00:00"),
        ).date().isoformat()
    except ValueError:
        return value


def _normalize_cto_numeric_fields(
    value: dict[str, Any],
) -> dict[str, Any]:
    numeric_keys = {
        "value",
        "min",
        "max",
        "quantity",
        "effluent_volume",
    }

    def normalize(item: Any) -> Any:
        if isinstance(item, list):
            return [normalize(child) for child in item]

        if not isinstance(item, dict):
            return item

        result: dict[str, Any] = {}

        for key, child in item.items():
            if key in numeric_keys and isinstance(child, str):
                result[key] = _parse_numeric_value(child)
            else:
                result[key] = normalize(child)

        return result

    return normalize(value)


def _parse_numeric_value(value: str) -> float | None:
    cleaned = value.strip()

    if not cleaned:
        return None

    cleaned = cleaned.replace(",", "")

    match = re.fullmatch(
        r"[-+]?(?:\d+(?:\.\d+)?|\.\d+)",
        cleaned,
    )

    if not match:
        return value

    parsed = float(cleaned)

    if not math.isfinite(parsed):
        return value

    return parsed


class ExtractionService:
    def __init__(
        self,
        settings: Settings,
        provider: NVIDIAProvider | None = None,
    ) -> None:
        self.settings = settings
        self.pdf_service = PDFService(settings)

        if provider is None:
            self.provider = NVIDIAProvider(settings)
            self._owns_provider = True
        else:
            self.provider = provider
            self._owns_provider = False

    @staticmethod
    def _build_system_prompt(
        document_type: str,
        schema: Type[BaseModel],
    ) -> str:
        schema_json = schema.model_json_schema()

        base_rules = """
You are a document extraction system.

Extract only information that is explicitly visible in the provided document.

Do not guess.
Do not infer missing values.
Do not calculate values unless the document explicitly provides the final value.
Do not use outside knowledge.
Do not treat likely information as certain.
If a value cannot be determined reliably, return null.

Return only valid JSON.
The JSON must match the provided schema exactly.
Do not include markdown.
Do not include explanations outside the JSON.
"""

        if document_type == "lab_report":
            return f"""
{base_rules}

This is an environmental or industrial laboratory report.

Populate the generic document fields from the report.

Also populate the `module2` object for the Industry Module 2 intake.

Parameter mapping rules:

1. `ammoniacal_n`
   Accept only clearly equivalent labels such as:
   - Ammoniacal N
   - Ammoniacal Nitrogen
   - NH3-N
   - NH₃-N

2. `tkn`
   Accept only clearly equivalent labels such as:
   - TKN
   - Total Kjeldahl Nitrogen
   - Total Kjeldahl N

3. `ph`
   Extract only a pH measurement explicitly shown in the report.

4. `effluent_volume_kld`
   Extract only an explicitly stated effluent volume in KLD or KL/day.
   Do not calculate or convert units.
   If the report only provides another unit, leave this field null and
   preserve the source information in the generic fields if available.

5. `sample_date`
   Prefer the actual sample collection date.
   Do not use the report issue date unless the document explicitly identifies
   it as the sample collection date.

6. `lab_name`
   Extract the laboratory name exactly as shown.

7. `nabl_accredited`
   - true only when the document explicitly supports NABL accreditation.
   - false only when the document explicitly states the laboratory or report
     is not NABL accredited.
   - null when accreditation cannot be determined.

8. `nabl_accreditation_number`
   Extract only an explicitly visible NABL accreditation/certificate number.

Do not mark a laboratory as NABL accredited merely because it looks reputable,
has a laboratory name, or has another accreditation.

JSON schema:
{schema_json}
"""

        return f"""
{base_rules}

JSON schema:
{schema_json}
"""

    async def extract(
        self,
        *,
        document_id: str,
        document_type: str,
        document_url: str,
    ) -> dict[str, Any]:
        DocumentService.validate_document_type(document_type)
        DocumentService.validate_document_id(document_id)
        DocumentService.validate_url(document_url)

        schema = SCHEMA_MAP.get(document_type)

        if schema is None:
            raise ExtractionError(
                "Unsupported document type.",
                status_code=400,
                code="UNSUPPORTED_DOCUMENT_TYPE",
            )

        try:
            pdf_bytes = await self.pdf_service.download(
                document_url,
            )
            page_images = self.pdf_service.render_pages(
                pdf_bytes,
            )
        except PDFProcessingError as exc:
            raise ExtractionError(
                str(exc),
                status_code=400,
                code="INVALID_DOCUMENT",
            ) from exc

        page_count = len(page_images)

        if page_count < 1:
            raise ExtractionError(
                "Document does not contain any pages.",
                status_code=400,
                code="EMPTY_DOCUMENT",
            )

        batches = [
            page_images[index : index + self.settings.pages_per_batch]
            for index in range(
                0,
                len(page_images),
                self.settings.pages_per_batch,
            )
        ]

        system_prompt = self._build_system_prompt(
            document_type,
            schema,
        )

        extracted_results: list[dict[str, Any]] = []

        for batch_index, batch in enumerate(batches, start=1):
            try:
                response = await self.provider.extract(
                    system_prompt=system_prompt,
                    images=batch,
                )
            except NVIDIAProviderError as exc:
                logger.warning(
                    "AI provider extraction failed document=%s batch=%s/%s",
                    document_id,
                    batch_index,
                    len(batches),
                )
                raise ExtractionError(
                    "AI provider extraction failed.",
                    status_code=502,
                    code="AI_PROVIDER_FAILED",
                ) from exc

            try:
                parsed = parse_model_json(response)
            except JSONExtractionError as exc:
                logger.warning(
                    "AI returned invalid JSON document=%s batch=%s/%s",
                    document_id,
                    batch_index,
                    len(batches),
                )
                raise ExtractionError(
                    "AI returned invalid structured output.",
                ) from exc

            if not isinstance(parsed, dict):
                raise ExtractionError(
                    "AI returned structured output but the root value was not an object."
                )

            extracted_results.append(parsed)

        merged = self._merge_extraction_results(
            extracted_results,
        )

        normalized = _normalize_dates(merged)

        if document_type == "cto":
            normalized = _normalize_cto_numeric_fields(
                normalized,
            )

        try:
            validated = schema.model_validate(
                normalized,
            )
        except ValidationError as exc:
            logger.warning(
                "AI extraction schema validation failed document=%s type=%s",
                document_id,
                document_type,
            )
            logger.debug(
                "AI schema validation details: %s",
                exc,
            )
            raise ExtractionError(
                "AI extraction did not match the required schema.",
            ) from exc

        return {
            "status": "completed",
            "documentId": document_id,
            "documentType": document_type,
            "model": self.settings.nvidia_model,
            "fields": validated.model_dump(
                mode="json",
            ),
            "pageCount": page_count,
        }

    @classmethod
    def _merge_extraction_results(
        cls,
        results: list[dict[str, Any]],
    ) -> dict[str, Any]:
        if not results:
            return {}

        merged: dict[str, Any] = {}

        for result in results:
            if not isinstance(result, dict):
                continue

            for key, value in result.items():
                if key not in merged:
                    if isinstance(value, list):
                        merged[key] = cls._deduplicate_list(
                            value,
                        )
                    else:
                        merged[key] = value

                    continue

                existing = merged[key]

                if (
                    isinstance(existing, list)
                    and isinstance(value, list)
                ):
                    merged[key] = cls._deduplicate_list(
                        existing + value,
                    )
                    continue

                if (
                    isinstance(existing, dict)
                    and isinstance(value, dict)
                ):
                    merged[key] = cls._merge_extraction_results(
                        [existing, value],
                    )
                    continue

                if (
                    _is_missing(existing)
                    and not _is_missing(value)
                ):
                    merged[key] = value

        return merged

    @staticmethod
    def _deduplicate_list(
        values: list[Any],
    ) -> list[Any]:
        deduplicated: list[Any] = []
        seen: set[str] = set()

        for value in values:
            try:
                marker = repr(value)
            except Exception:
                marker = str(value)

            if marker in seen:
                continue

            seen.add(marker)
            deduplicated.append(value)

        return deduplicated

    async def close(self) -> None:
        if not self._owns_provider:
            return

        await self.provider.close()