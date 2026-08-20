# ai/app/schemas/extraction/cto.py

from datetime import date
from pydantic import BaseModel, ConfigDict, Field


class CTODischargeLimit(BaseModel):
    model_config = ConfigDict(extra="forbid")

    parameter: str | None = Field(default=None, max_length=200)
    value: float | None = None
    unit: str | None = Field(default=None, max_length=100)


class CTOEffluentVolume(BaseModel):
    model_config = ConfigDict(extra="forbid")

    value: float | None = None
    unit: str | None = Field(default=None, max_length=100)


class CTOExtraction(BaseModel):
    model_config = ConfigDict(extra="forbid")

    consent_number: str | None = Field(default=None, max_length=300)
    company_name: str | None = Field(default=None, max_length=500)

    issue_date: date | None = None
    valid_from: date | None = None
    valid_until: date | None = None

    issuing_spcb: str | None = Field(default=None, max_length=300)
    issuing_state: str | None = Field(default=None, max_length=100)

    pollution_category: str | None = Field(default=None, max_length=200)

    authorized_activity_description: str | None = Field(
        default=None,
        max_length=4000,
    )

    discharge_limit: CTODischargeLimit = Field(
        default_factory=CTODischargeLimit,
    )

    effluent_volume: CTOEffluentVolume = Field(
        default_factory=CTOEffluentVolume,
    )

    hazardous_waste_authorization_present: bool | None = None

    extraction_notes: str | None = Field(
        default=None,
        max_length=2000,
    )