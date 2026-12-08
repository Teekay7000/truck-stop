
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


TruckType = Literal[
    "heavy_truck",
    "articulated_truck",
    "rigid_truck",
    "superlink",
    "tanker",
    "refrigerated_truck",
    "flatbed"
]


class TruckCreate(BaseModel):
    registration_number: str = Field(min_length=2, max_length=30)
    make: str = Field(min_length=1, max_length=100)
    model: str = Field(min_length=1, max_length=100)
    year: int = Field(ge=1950, le=2100)
    truck_type: TruckType
    maximum_weight: Decimal = Field(gt=0)


class TruckUpdate(BaseModel):
    registration_number: str | None = Field(default=None, min_length=2, max_length=30)
    make: str | None = Field(default=None, min_length=1, max_length=100)
    model: str | None = Field(default=None, min_length=1, max_length=100)
    year: int | None = Field(default=None, ge=1950, le=2100)
    truck_type: TruckType | None = None
    maximum_weight: Decimal | None = Field(default=None, gt=0)


class TruckResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    truck_id: int
    driver_id: int
    company_id: int | None
    registration_number: str
    make: str
    model: str
    year: int
    truck_type: str
    maximum_weight: Decimal
    is_active: bool
