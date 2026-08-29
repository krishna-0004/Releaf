
from datetime import date
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

class GSTExtraction(BaseModel):
    model_config = ConfigDict(extra="forbid")
    gstin: Optional[str] = Field(default=None, min_length=15, max_length=15)
    legal_business_name: Optional[str] = Field(default=None, max_length=300)
    trade_name: Optional[str] = Field(default=None, max_length=300)
    registration_date: Optional[date] = None
    registration_status: Optional[str] = Field(default=None, max_length=100)
    constitution_of_business: Optional[str] = Field(default=None, max_length=200)
    principal_place_of_business: Optional[str] = Field(default=None, max_length=1000)
    state: Optional[str] = Field(default=None, max_length=100)
    extraction_notes: Optional[str] = Field(default=None, max_length=2000)

