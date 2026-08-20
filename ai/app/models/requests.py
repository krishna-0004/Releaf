# app/models/requests.py

from typing import Literal
from pydantic import AnyHttpUrl, BaseModel, ConfigDict, Field, field_validator

DocumentType = Literal[
    "cto",
    "gst_certificate",
    "lab_report",
    "certificate_of_analysis",
]


class ServiceTestRequest(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )

    message: str = Field(min_length=1, max_length=500)


class DocumentExtractionRequest(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )

    document_id: str = Field(min_length=1, max_length=100)
    document_type: DocumentType
    document_url: AnyHttpUrl

    @field_validator("document_id")
    @classmethod
    def validate_document_id(
        cls,
        value: str,
    ) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Document ID is required.")

        return value