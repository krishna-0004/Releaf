# ai/app/schemas/extraction/lab_report.py

from datetime import date

from pydantic import BaseModel, ConfigDict, Field


class LabReportExtraction(BaseModel):
    model_config = ConfigDict(extra="forbid")

    ammoniacal_n: float | None = Field(
        default=None,
        ge=0,
        le=10000,
    )

    ammoniacal_n_unit: str | None = Field(
        default=None,
        max_length=100,
    )

    tkn: float | None = Field(
        default=None,
        ge=0,
        le=10000,
    )

    tkn_unit: str | None = Field(
        default=None,
        max_length=100,
    )

    ph: float | None = Field(
        default=None,
        ge=0,
        le=14,
    )

    effluent_volume_kld: float | None = Field(
        default=None,
        ge=0,
        le=10000000,
    )

    effluent_volume_unit: str | None = Field(
        default=None,
        max_length=100,
    )

    sample_date: date | None = None

    lab_name: str | None = Field(
        default=None,
        max_length=300,
    )

    nabl_accredited: bool | None = None

    nabl_accreditation_number: str | None = Field(
        default=None,
        max_length=200,
    )

    extraction_notes: str | None = Field(
        default=None,
        max_length=2000,
    )