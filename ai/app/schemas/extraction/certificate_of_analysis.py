# ai/app/schemas/extraction/certificate_of_analysis.py

from datetime import date
from pydantic import BaseModel, ConfigDict, Field


class CoAParameter(BaseModel):
    model_config = ConfigDict(extra="forbid")

    parameter: str = Field(min_length=1, max_length=200)
    value: float | None = None
    text_value: str | None = Field(default=None, max_length=500)
    unit: str | None = Field(default=None, max_length=100)
    specification: str | None = Field(default=None, max_length=300)


class CertificateOfAnalysisExtraction(BaseModel):
    model_config = ConfigDict(extra="forbid")

    certificate_number: str | None = Field(default=None, max_length=200)
    issue_date: date | None = None
    manufacturer_name: str | None = Field(default=None, max_length=300)
    product_name: str | None = Field(default=None, max_length=300)
    batch_number: str | None = Field(default=None, max_length=200)
    quantity: float | None = None
    quantity_unit: str | None = Field(default=None, max_length=100)
    parameters: list[CoAParameter] = Field(
        default_factory=list,
        max_length=100,
    )
    conclusion: str | None = Field(default=None, max_length=2000)
    extraction_notes: str | None = Field(default=None, max_length=2000)