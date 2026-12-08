
from datetime import date

from pydantic import BaseModel, ConfigDict, Field


class DriverProfileCreate(BaseModel):
    licence_number: str = Field(min_length=3, max_length=50)
    licence_code: str = Field(min_length=1, max_length=20)
    professional_driving_permit: bool = False
    pdp_expiry_date: date | None = None
    company_id: int | None = Field(default=None, gt=0)


class DriverProfileUpdate(BaseModel):
    licence_number: str | None = Field(default=None, min_length=3, max_length=50)
    licence_code: str | None = Field(default=None, min_length=1, max_length=20)
    professional_driving_permit: bool | None = None
    pdp_expiry_date: date | None = None
    company_id: int | None = Field(default=None, gt=0)


class DriverProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    driver_id: int
    user_id: int
    company_id: int | None
    licence_number: str
    licence_code: str
    professional_driving_permit: bool
    pdp_expiry_date: date | None

