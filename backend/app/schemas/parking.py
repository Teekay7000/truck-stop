
from datetime import datetime

from pydantic import BaseModel, Field, model_validator


class ParkingSpaceCreate(BaseModel):
    truck_stop_id: int = Field(gt=0)
    space_number: str = Field(min_length=1, max_length=30)
    space_type: str = Field(min_length=1, max_length=50)


class ParkingSpaceUpdate(BaseModel):
    space_number: str | None = Field(default=None, min_length=1, max_length=30)
    space_type: str | None = Field(default=None, min_length=1, max_length=50)
    is_active: bool | None = None


class ParkingAvailabilityRequest(BaseModel):
    arrival_time: datetime
    departure_time: datetime

    @model_validator(mode="after")
    def validate_booking_period(self):
        if self.arrival_time.tzinfo is None or self.departure_time.tzinfo is None:
            raise ValueError("Arrival and departure times must include a timezone.")

        if self.departure_time <= self.arrival_time:
            raise ValueError("Departure time must be after arrival time.")

        return self
