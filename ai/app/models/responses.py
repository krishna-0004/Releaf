# app/models/responses.py

from typing import Any
from pydantic import BaseModel, ConfigDict, Field

class ExtractionResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: str = Field(min_length=1, max_length=50)
    document_id: str = Field(min_length=1, max_length=100)
    document_type: str = Field(min_length=1, max_length=100)
    model: str = Field(min_length=1, max_length=300)
    fields: dict[str, Any]
    page_count: int = Field(ge=1, le=100)
    request_id: str = Field(min_length=1, max_length=128)