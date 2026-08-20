# ai/app/schemas/extraction/common.py

from datetime import date
from pydantic import BaseModel, ConfigDict, Field


class CommonExtractionFields(BaseModel):
    model_config = ConfigDict(extra="forbid")

    document_number: str | None = Field(default=None, max_length=200)
    issue_date: date | None = None
    valid_from: date | None = None
    valid_until: date | None = None
    holder_name: str | None = Field(default=None, max_length=300)
    company_name: str | None = Field(default=None, max_length=300)
    issuing_authority: str | None = Field(default=None, max_length=300)
    issuing_state: str | None = Field(default=None, max_length=100)
    confidence_note: str | None = Field(default=None, max_length=1000)