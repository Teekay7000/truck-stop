
# TRUCK STOP NETWORK - PYDANTIC SCHEMAS
from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field



# BASE SCHEMA
class BaseSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ROLES
class RoleBase(BaseModel):
    role_name: str = Field(min_length=2, max_length=50)
    description: Optional[str] = None


class RoleCreate(RoleBase):
    pass


class RoleResponse(RoleBase, BaseSchema):
    role_id: int
    created_at: datetime



# USERS
class UserBase(BaseModel):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    phone_number: Optional[str] = Field(default=None, max_length=20)


class UserCreate(BaseSchema):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    phone_number: Optional[str] = Field(default=None, max_length=20)
    password: str = Field(min_length=8, max_length=72)


class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    phone_number: Optional[str] = Field(default=None, max_length=20)
    is_active: Optional[bool] = None


class UserResponse(BaseSchema):
    user_id: int
    first_name: str
    last_name: str
    email: Optional[EmailStr]
    phone_number: Optional[str]
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime] = None



# USER ROLES
class UserRoleCreate(BaseModel):
    user_id: int
    role_id: int


class UserRoleResponse(UserRoleCreate, BaseSchema):
    pass



# COMPANIES
class CompanyBase(BaseModel):
    company_name: str = Field(min_length=2, max_length=150)
    registration_number: str = Field(min_length=1, max_length=50)
    email: EmailStr
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = None


class CompanyCreate(CompanyBase):
    pass


class CompanyUpdate(BaseModel):
    company_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = None


class CompanyResponse(CompanyBase, BaseSchema):
    company_id: int
    verification_status: str
    created_at: datetime
    updated_at: datetime



# COMPANY USERS
class CompanyUserCreate(BaseModel):
    company_id: int
    user_id: int
    company_role: str
    membership_status: str = "pending"


class CompanyUserResponse(CompanyUserCreate, BaseSchema):
    pass



# DRIVERS
class DriverBase(BaseModel):
    licence_number: str = Field(min_length=1, max_length=50)
    licence_code: str = Field(min_length=1, max_length=10)
    has_pdp: bool = False
    pdp_expiry_date: Optional[date] = None


class DriverCreate(DriverBase):
    user_id: int


class DriverUpdate(BaseModel):
    licence_code: Optional[str] = Field(default=None, min_length=1, max_length=10)
    has_pdp: Optional[bool] = None
    pdp_expiry_date: Optional[date] = None


class DriverResponse(DriverBase, BaseSchema):
    driver_id: int
    user_id: int
    created_at: datetime



# TRUCKS
class TruckBase(BaseModel):
    registration_number: str = Field(min_length=1, max_length=30)
    make: Optional[str] = Field(default=None, max_length=100)
    model: Optional[str] = Field(default=None, max_length=100)
    year: Optional[int] = Field(default=None, ge=1900, le=2100)
    truck_type: str
    max_weight: Optional[Decimal] = Field(default=None, gt=0)


class TruckCreate(TruckBase):
    company_id: int


class TruckUpdate(BaseModel):
    registration_number: Optional[str] = Field(default=None, min_length=1, max_length=30)
    make: Optional[str] = Field(default=None, max_length=100)
    model: Optional[str] = Field(default=None, max_length=100)
    year: Optional[int] = Field(default=None, ge=1900, le=2100)
    truck_type: Optional[str] = None
    max_weight: Optional[Decimal] = Field(default=None, gt=0)
    is_active: Optional[bool] = None


class TruckResponse(TruckBase, BaseSchema):
    truck_id: int
    company_id: int
    is_active: bool
    created_at: datetime
    updated_at: datetime



# TRUCK STOPS
class TruckStopBase(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    address: str
    city: str = Field(min_length=1, max_length=100)
    province: str = Field(min_length=1, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    latitude: Optional[Decimal] = None
    longitude: Optional[Decimal] = None
    contact_number: Optional[str] = Field(default=None, max_length=20)
    total_parking_capacity: int = Field(ge=0)


class TruckStopCreate(TruckStopBase):
    pass


class TruckStopUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    address: Optional[str] = None
    city: Optional[str] = Field(default=None, min_length=1, max_length=100)
    province: Optional[str] = Field(default=None, min_length=1, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    latitude: Optional[Decimal] = None
    longitude: Optional[Decimal] = None
    contact_number: Optional[str] = Field(default=None, max_length=20)
    total_parking_capacity: Optional[int] = Field(default=None, ge=0)
    is_active: Optional[bool] = None


class TruckStopResponse(TruckStopBase, BaseSchema):
    truck_stop_id: int
    approval_status: str
    is_active: bool
    created_at: datetime
    updated_at: datetime



# TRUCK STOP OPERATORS
class TruckStopOperatorCreate(BaseModel):
    user_id: int
    truck_stop_id: int
    operator_role: str = "manager"


class TruckStopOperatorResponse(TruckStopOperatorCreate, BaseSchema):
    pass


# PARKING SPACES
class ParkingSpaceBase(BaseModel):
    space_number: str = Field(min_length=1, max_length=30)
    space_type: str
    is_active: bool = True


class ParkingSpaceCreate(ParkingSpaceBase):
    truck_stop_id: int


class ParkingSpaceUpdate(BaseModel):
    space_number: Optional[str] = Field(default=None, min_length=1, max_length=30)
    space_type: Optional[str] = None
    is_active: Optional[bool] = None


class ParkingSpaceResponse(ParkingSpaceBase, BaseSchema):
    parking_space_id: int
    truck_stop_id: int
    created_at: datetime


# FACILITIES
class FacilityBase(BaseModel):
    facility_name: str = Field(min_length=1, max_length=100)
    description: Optional[str] = None
    is_available: bool = True


class FacilityCreate(FacilityBase):
    truck_stop_id: int


class FacilityUpdate(BaseModel):
    facility_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = None
    is_available: Optional[bool] = None


class FacilityResponse(FacilityBase, BaseSchema):
    facility_id: int
    truck_stop_id: int
    created_at: datetime


# BOOKINGS
class BookingBase(BaseModel):
    truck_id: int
    truck_stop_id: int
    parking_space_id: int
    arrival_time: datetime
    departure_time: datetime
    total_amount: Decimal = Field(ge=0)


class BookingCreate(BookingBase):
    pass


class BookingUpdate(BaseModel):
    arrival_time: Optional[datetime] = None
    departure_time: Optional[datetime] = None


class BookingResponse(BookingBase, BaseSchema):
    booking_id: int
    user_id: int
    booking_status: str
    created_at: datetime
    updated_at: datetime


# SUBSCRIPTION PLANS
class SubscriptionPlanBase(BaseModel):
    plan_name: str = Field(min_length=2, max_length=100)
    description: Optional[str] = None
    monthly_price: Decimal = Field(ge=0)
    is_active: bool = True


class SubscriptionPlanCreate(SubscriptionPlanBase):
    pass


class SubscriptionPlanUpdate(BaseModel):
    plan_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    description: Optional[str] = None
    monthly_price: Optional[Decimal] = Field(default=None, ge=0)
    is_active: Optional[bool] = None


class SubscriptionPlanResponse(SubscriptionPlanBase, BaseSchema):
    plan_id: int
    created_at: datetime



# SUBSCRIPTIONS
class SubscriptionCreate(BaseModel):
    company_id: int
    plan_id: int
    start_date: date
    end_date: Optional[date] = None


class SubscriptionUpdate(BaseModel):
    plan_id: Optional[int] = None
    end_date: Optional[date] = None


class SubscriptionResponse(SubscriptionCreate, BaseSchema):
    subscription_id: int
    status: str
    created_at: datetime
    updated_at: datetime


# PAYMENTS
class PaymentCreate(BaseModel):
    subscription_id: Optional[int] = None
    booking_id: Optional[int] = None
    amount: Decimal = Field(gt=0)
    payment_reference: str = Field(min_length=1, max_length=100)


class PaymentUpdate(BaseModel):
    pass


class PaymentResponse(PaymentCreate, BaseSchema):
    payment_id: int
    status: str
    payment_date: Optional[datetime] = None
    created_at: datetime



# NOTIFICATIONS
class NotificationCreate(BaseModel):
    user_id: int
    title: str = Field(min_length=1, max_length=150)
    message: str
    notification_type: str


class NotificationUpdate(BaseModel):
    is_read: Optional[bool] = None


class NotificationResponse(NotificationCreate, BaseSchema):
    notification_id: int
    is_read: bool
    created_at: datetime



# AUDIT LOGS
class AuditLogCreate(BaseModel):
    user_id: Optional[int] = None
    action: str
    entity_type: str
    entity_id: Optional[int] = None
    description: Optional[str] = None
    ip_address: Optional[str] = None


class AuditLogResponse(AuditLogCreate, BaseSchema):
    audit_log_id: int
    created_at: datetime
