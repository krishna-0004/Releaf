# ai/app/schemas/extraction/lab_report.py

from datetime import date
from pydantic import BaseModel, Field


class LabMeasurement(BaseModel):
    model_config = {"extra": "forbid"}

    parameter: str = Field(min_length=1, max_length=200)
    value: float | None = None
    unit: str | None = Field(default=None, max_length=100)
    method: str | None = Field(default=None, max_length=300)
    specification: str | None = Field(default=None, max_length=300)


class Module2LabMeasurement(BaseModel):
    model_config = {"extra": "forbid"}

    ammoniacal_n: float | None = Field(
        default=None,
        ge=0,
        le=10000,
        description=(
            "Ammoniacal Nitrogen value. Accept aliases such as "
            "'Ammoniacal N', 'Ammoniacal Nitrogen', 'NH3-N' or equivalent."
        ),
    )
    ammoniacal_n_unit: str | None = Field(default=None, max_length=100)
    tkn: float | None = Field(
        default=None,
        ge=0,
        le=10000,
        description=(
            "Total Kjeldahl Nitrogen value. Accept aliases such as "
            "'TKN', 'Total Kjeldahl Nitrogen', or 'Total Kjeldahl N'."
        ),
    )
    tkn_unit: str | None = Field(default=None, max_length=100)
    ph: float | None = Field(default=None, ge=0, le=14)
    effluent_volume_kld: float | None = Field(
        default=None,
        ge=0,
        le=10000000,
        description=(
            "Effluent volume normalized to KLD only when the source "
            "explicitly provides KLD or an unambiguous equivalent."
        ),
    )
    effluent_volume_unit: str | None = Field(default=None, max_length=100)
    sample_date: date | None = None
    lab_name: str | None = Field(default=None, max_length=300)
    nabl_accredited: bool | None = Field(
        default=None,
        description=(
            "True only when the document explicitly supports NABL "
            "accreditation. False only when the document explicitly "
            "states non-accreditation. Null when not determinable."
        ),
    )
    nabl_accreditation_number: str | None = Field(default=None, max_length=200)
    extraction_notes: str | None = Field(default=None, max_length=2000)


class LabReportExtraction(BaseModel):
    model_config = {"extra": "forbid"}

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
    module2: Module2LabMeasurement