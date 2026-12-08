
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class BookingCreate(BaseModel):
    truck_id: int = Field(gt=0)
    truck_stop_id: int = Field(gt=0)
    parking_space_id: int | None = Field(default=None, gt=0)
    arrival_time: datetime
    departure_time: datetime

    @model_validator(mode="after")
    def validate_booking_period(self):
        if self.arrival_time.tzinfo is None:
            raise ValueError("Arrival time must include a timezone.")

        if self.departure_time.tzinfo is None:
            raise ValueError("Departure time must include a timezone.")

        if self.departure_time <= self.arrival_time:
            raise ValueError("Departure time must be after arrival time.")

        return self


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    booking_id: int
    driver_id: int
    truck_id: int
    truck_stop_id: int
    parking_space_id: int
    arrival_time: datetime
    departure_time: datetime
    booking_status: str
    total_amount: Decimal | None = None


class BookingStatusUpdate(BaseModel):
    booking_status: str = Field(
        pattern="^(confirmed|cancelled|checked_in|completed)$"
    )
