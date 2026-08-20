# ai/app/schemas/extraction/lab_report.py

from datetime import date
from pydantic import BaseModel, ConfigDict, Field


class LabMeasurement(BaseModel):
    model_config = ConfigDict(extra="forbid")

    parameter: str = Field(min_length=1, max_length=200)
    value: float | None = None
    unit: str | None = Field(default=None, max_length=100)
    method: str | None = Field(default=None, max_length=300)
    specification: str | None = Field(default=None, max_length=300)


class LabReportExtraction(BaseModel):
    model_config = ConfigDict(extra="forbid")

    report_number: str | None = Field(default=None, max_length=200)
    report_date: date | None = None
    laboratory_name: str | None = Field(default=None, max_length=300)
    sample_name: str | None = Field(default=None, max_length=300)
    sample_id: str | None = Field(default=None, max_length=200)
    sample_collection_date: date | None = None
    measurements: list[LabMeasurement] = Field(
        default_factory=list,
        max_length=100,
    )
    conclusion: str | None = Field(default=None, max_length=2000)
    extraction_notes: str | None = Field(default=None, max_length=2000)