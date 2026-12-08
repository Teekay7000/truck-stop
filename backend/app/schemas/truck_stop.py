
from typing import Literal

from pydantic import BaseModel, Field


class TruckStopCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    description: str | None = None
    address: str = Field(min_length=3, max_length=255)
    city: str = Field(min_length=2, max_length=100)
    province: str = Field(min_length=2, max_length=100)
    postal_code: str | None = Field(default=None, max_length=20)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    contact_number: str | None = Field(default=None, max_length=30)
    total_parking_capacity: int = Field(gt=0)
    approval_status: Literal["pending", "approved", "rejected"] = "approved"
