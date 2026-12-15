from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field, ConfigDict


class FacilityCreate(BaseModel):
    truck_stop_id: int = Field(gt=0)
    facility_name: str = Field(min_length=2, max_length=120)
    description: str | None = None
    is_available: bool = True


class FacilityUpdate(BaseModel):
    facility_name: str | None = Field(default=None, min_length=2, max_length=120)
    description: str | None = None
    is_available: bool | None = None


class ServiceCreate(BaseModel):
    truck_stop_id: int = Field(gt=0)
    service_name: str = Field(min_length=2, max_length=120)
    description: str | None = None
    price: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    is_available: bool = True


class ServiceUpdate(BaseModel):
    service_name: str | None = Field(default=None, min_length=2, max_length=120)
    description: str | None = None
    price: Decimal | None = Field(default=None, ge=0, max_digits=10, decimal_places=2)
    is_available: bool | None = None


class ServiceOrderItemCreate(BaseModel):
    service_id: int = Field(gt=0)
    quantity: int = Field(gt=0, le=100)


class ServiceOrderCreate(BaseModel):
    truck_stop_id: int = Field(gt=0)
    booking_id: int | None = Field(default=None, gt=0)
    items: list[ServiceOrderItemCreate] = Field(min_length=1)


class ServiceOrderStatusUpdate(BaseModel):
    order_status: Literal["pending", "processing", "completed", "cancelled"]


class PaymentCreate(BaseModel):
    booking_id: int | None = Field(default=None, gt=0)
    service_order_id: int | None = Field(default=None, gt=0)
    payment_method: str = Field(min_length=2, max_length=50)


class PaymentStatusUpdate(BaseModel):
    payment_status: Literal["pending", "paid", "failed", "refunded"]
    payment_reference: str | None = Field(default=None, max_length=150)


class NotificationCreate(BaseModel):
    user_id: int = Field(gt=0)
    title: str = Field(min_length=2, max_length=150)
    message: str = Field(min_length=2)
    type: str = Field(default="general", min_length=2, max_length=50)


class NotificationReadUpdate(BaseModel):
    is_read: bool


class CompanyCreate(BaseModel):
    company_name: str = Field(min_length=2, max_length=150)
    registration_number: str | None = Field(default=None, max_length=80)
    email: str | None = Field(default=None, max_length=255)
    phone_number: str | None = Field(default=None, max_length=30)
    address: str | None = None
    verification_status: Literal["pending", "verified", "rejected"] = "pending"


class CompanyUpdate(BaseModel):
    company_name: str | None = Field(default=None, min_length=2, max_length=150)
    registration_number: str | None = Field(default=None, max_length=80)
    email: str | None = Field(default=None, max_length=255)
    phone_number: str | None = Field(default=None, max_length=30)
    address: str | None = None
    verification_status: Literal["pending", "verified", "rejected"] | None = None


class UserStatusUpdate(BaseModel):
    is_active: bool


class TruckStopUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    description: str | None = None
    address: str | None = Field(default=None, min_length=3, max_length=255)
    city: str | None = Field(default=None, min_length=2, max_length=100)
    province: str | None = Field(default=None, min_length=2, max_length=100)
    postal_code: str | None = Field(default=None, max_length=20)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    contact_number: str | None = Field(default=None, max_length=30)
    total_parking_capacity: int | None = Field(default=None, gt=0)
    approval_status: Literal["pending", "approved", "rejected"] | None = None
    is_active: bool | None = None
