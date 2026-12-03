from datetime import date, datetime
from decimal import Decimal
from typing import Optional, Literal
from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator


class BaseSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# Accounts and authentication
class UserCreate(BaseModel):
    first_name: str = Field(min_length=2, max_length=100)
    last_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    phone_number: Optional[str] = Field(default=None, max_length=20)
    password: str = Field(min_length=8, max_length=72)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseSchema):
    user_id: int
    first_name: str
    last_name: str
    email: EmailStr
    phone_number: Optional[str]
    is_active: bool
    created_at: datetime
    updated_at: datetime
    roles: list[str] = Field(default_factory=list)


class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    last_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    phone_number: Optional[str] = Field(default=None, max_length=20)


# Driver profile
class DriverCreate(BaseModel):
    licence_number: str = Field(min_length=1, max_length=50)
    licence_code: str = Field(min_length=1, max_length=10)
    professional_driving_permit: bool = False
    pdp_expiry_date: Optional[date] = None

    @model_validator(mode="after")
    def check_pdp(self):
        if not self.professional_driving_permit and self.pdp_expiry_date is not None:
            raise ValueError("PDP expiry date cannot be supplied when the driver has no PDP.")
        if self.professional_driving_permit and self.pdp_expiry_date is None:
            raise ValueError("Provide the PDP expiry date when a PDP is held.")
        return self


class DriverUpdate(BaseModel):
    licence_number: Optional[str] = Field(default=None, min_length=1, max_length=50)
    licence_code: Optional[str] = Field(default=None, min_length=1, max_length=10)
    professional_driving_permit: Optional[bool] = None
    pdp_expiry_date: Optional[date] = None

    @model_validator(mode="after")
    def check_pdp_update(self):
        if self.professional_driving_permit is False and self.pdp_expiry_date is not None:
            raise ValueError("PDP expiry date cannot be supplied when the driver has no PDP.")
        if self.professional_driving_permit is True and self.pdp_expiry_date is None:
            raise ValueError("Provide the PDP expiry date when enabling a PDP.")
        return self


class DriverResponse(BaseSchema):
    driver_id: int
    user_id: int
    licence_number: str
    licence_code: str
    professional_driving_permit: bool
    pdp_expiry_date: Optional[date]
    location_sharing_enabled: bool
    created_at: datetime
    updated_at: datetime


# Trucks
TruckType = Literal["heavy_truck", "articulated_truck", "rigid_truck", "superlink", "tanker", "refrigerated_truck", "flatbed"]


class TruckCreate(BaseModel):
    registration_number: str = Field(min_length=1, max_length=20)
    make: Optional[str] = Field(default=None, max_length=100)
    model: Optional[str] = Field(default=None, max_length=100)
    year: Optional[int] = Field(default=None, ge=1900, le=2100)
    truck_type: TruckType
    maximum_weight: Optional[Decimal] = Field(default=None, gt=0)


class TruckUpdate(BaseModel):
    registration_number: Optional[str] = Field(default=None, min_length=1, max_length=20)
    make: Optional[str] = Field(default=None, max_length=100)
    model: Optional[str] = Field(default=None, max_length=100)
    year: Optional[int] = Field(default=None, ge=1900, le=2100)
    truck_type: Optional[TruckType] = None
    maximum_weight: Optional[Decimal] = Field(default=None, gt=0)
    is_active: Optional[bool] = None


class TruckResponse(BaseSchema):
    truck_id: int
    driver_id: int
    registration_number: str
    make: Optional[str]
    model: Optional[str]
    year: Optional[int]
    truck_type: str
    maximum_weight: Optional[Decimal]
    is_active: bool
    created_at: datetime
    updated_at: datetime


# Truck stops
Province = Literal["Gauteng", "North West", "Free State", "Northern Cape", "KwaZulu-Natal", "Eastern Cape", "Western Cape", "Limpopo", "Mpumalanga"]


class TruckStopCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    description: Optional[str] = None
    street_address: str = Field(min_length=2, max_length=255)
    city: str = Field(min_length=2, max_length=100)
    province: Province
    postal_code: Optional[str] = Field(default=None, max_length=10)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    contact_number: Optional[str] = Field(default=None, max_length=20)


class TruckStopUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    description: Optional[str] = None
    street_address: Optional[str] = Field(default=None, min_length=2, max_length=255)
    city: Optional[str] = Field(default=None, min_length=2, max_length=100)
    province: Optional[Province] = None
    postal_code: Optional[str] = Field(default=None, max_length=10)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    contact_number: Optional[str] = Field(default=None, max_length=20)


class TruckStopResponse(BaseModel):
    truck_stop_id: int
    name: str
    description: Optional[str] = None
    street_address: str
    city: str
    province: str
    postal_code: Optional[str] = None
    contact_number: Optional[str] = None
    approval_status: str
    is_active: bool
    latitude: Optional[float] = None
    longitude: Optional[float] = None


# Parking spaces
class ParkingSpaceCreate(BaseModel):
    space_number: str = Field(min_length=1, max_length=30)
    space_type: str = Field(min_length=1, max_length=50)


class ParkingSpaceUpdate(BaseModel):
    space_type: Optional[str] = Field(default=None, max_length=50)
    is_active: Optional[bool] = None


class ParkingSpaceResponse(BaseSchema):
    parking_space_id: int
    truck_stop_id: int
    space_number: str
    space_type: str
    is_active: bool
    created_at: datetime


# Facilities
FacilityType = Literal["controlled_access_parking", "security_personnel", "surveillance", "lighting", "perimeter_protection", "accommodation", "sleeping_facilities", "restaurant", "food_services", "bathrooms", "showers", "driver_rest_area", "other"]


class FacilityCreate(BaseModel):
    facility_type: FacilityType
    facility_name: str = Field(min_length=2, max_length=100)
    description: Optional[str] = None


class FacilityUpdate(BaseModel):
    facility_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    description: Optional[str] = None
    is_available: Optional[bool] = None


class FacilityResponse(BaseSchema):
    facility_id: int
    truck_stop_id: int
    facility_type: str
    facility_name: str
    description: Optional[str]
    is_available: bool
    created_at: datetime


# Bookings
class BookingCreate(BaseModel):
    truck_id: int = Field(gt=0)
    truck_stop_id: int = Field(gt=0)
    parking_space_id: int = Field(gt=0)
    arrival_time: datetime
    departure_time: datetime

    @model_validator(mode="after")
    def check_times(self):
        if self.departure_time <= self.arrival_time:
            raise ValueError("Departure time must be later than arrival time.")
        if self.arrival_time.tzinfo is None or self.departure_time.tzinfo is None:
            raise ValueError("Arrival and departure times must include a timezone.")
        return self


class BookingStatusUpdate(BaseModel):
    booking_status: Literal["confirmed", "cancelled", "completed"]


class BookingResponse(BaseSchema):
    booking_id: int
    driver_id: int
    truck_id: int
    truck_stop_id: int
    parking_space_id: int
    arrival_time: datetime
    departure_time: datetime
    booking_status: str
    total_amount: Decimal
    created_at: datetime
    updated_at: datetime


# Payments. Amount is deliberately not accepted from the client.
class PaymentCreate(BaseModel):
    booking_id: int = Field(gt=0)


class PaymentResponse(BaseSchema):
    payment_id: int
    booking_id: int
    amount: Decimal
    payment_reference: Optional[str]
    payment_status: str
    payment_date: Optional[datetime]
    created_at: datetime


class PaymentStatusUpdate(BaseModel):
    payment_status: Literal["successful", "failed", "refunded"]


# Location sharing
class LocationSharingUpdate(BaseModel):
    enabled: bool


class DriverLocationUpdate(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    accuracy_metres: Optional[Decimal] = Field(default=None, ge=0)
    speed_kmh: Optional[Decimal] = Field(default=None, ge=0)
    heading: Optional[Decimal] = Field(default=None, ge=0, le=360)
    recorded_at: datetime

    @model_validator(mode="after")
    def check_timestamp(self):
        if self.recorded_at.tzinfo is None:
            raise ValueError("Location timestamp must include a timezone.")
        return self


class NearbyTruckStopResponse(BaseModel):
    truck_stop_id: int
    name: str
    street_address: str
    city: str
    province: str
    distance_km: float


# Notifications and common responses
class NotificationResponse(BaseSchema):
    notification_id: int
    user_id: int
    title: str
    message: str
    notification_type: Optional[str]
    is_read: bool
    created_at: datetime


class MessageResponse(BaseModel):
    message: str


class RoleResponse(BaseModel):
    role_name: str
