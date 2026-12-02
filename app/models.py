from sqlalchemy import (
    Column,
    BigInteger,
    Integer,
    SmallInteger,
    String,
    Text,
    Boolean,
    Date,
    DateTime,
    Numeric,
    ForeignKey,
    ForeignKeyConstraint,
    UniqueConstraint,
    CheckConstraint,
    func
)
from sqlalchemy.dialects.postgresql import INET

from app.database import Base


# 1. ROLES
class Role(Base):
    __tablename__ = "roles"

    role_id = Column(BigInteger, primary_key=True, autoincrement=True)
    role_name = Column(String(50), nullable=False, unique=True)
    description = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())



# 2. USERS
class User(Base):
    __tablename__ = "users"

    user_id = Column(BigInteger, primary_key=True, autoincrement=True)
    password_hash = Column(String(255), nullable=False)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True)
    phone_number = Column(String(20))
    is_active = Column(Boolean, nullable=False, server_default="true")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())



# 3. USER ROLES
class UserRole(Base):
    __tablename__ = "user_roles"

    user_role_id = Column(BigInteger, primary_key=True, autoincrement=True)
    user_id = Column(
        BigInteger,
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False
    )
    role_id = Column(
        BigInteger,
        ForeignKey("roles.role_id", ondelete="RESTRICT"),
        nullable=False
    )
    assigned_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("user_id", "role_id", name="uq_user_role"),
    )



# 4. COMPANIES
class Company(Base):
    __tablename__ = "companies"

    company_id = Column(BigInteger, primary_key=True, autoincrement=True)
    company_name = Column(String(200), nullable=False)
    registration_number = Column(String(50), unique=True)
    email = Column(String(255), unique=True)
    phone_number = Column(String(20))
    address = Column(Text)
    verification_status = Column(
        String(30),
        nullable=False,
        server_default="pending"
    )
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())



# 5. COMPANY USERS
class CompanyUser(Base):
    __tablename__ = "company_users"

    company_user_id = Column(BigInteger, primary_key=True, autoincrement=True)
    company_id = Column(
        BigInteger,
        ForeignKey("companies.company_id", ondelete="CASCADE"),
        nullable=False
    )
    user_id = Column(
        BigInteger,
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False
    )
    company_role = Column(String(30), nullable=False)
    membership_status = Column(
        String(20),
        nullable=False,
        server_default="pending"
    )
    joined_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("company_id", "user_id", name="uq_company_user"),
    )



# 6. DRIVERS
class Driver(Base):
    __tablename__ = "drivers"

    driver_id = Column(BigInteger, primary_key=True, autoincrement=True)
    user_id = Column(
        BigInteger,
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
        unique=True
    )
    licence_number = Column(String(50), nullable=False, unique=True)
    licence_code = Column(String(10), nullable=False)
    professional_driving_permit = Column(
        Boolean,
        nullable=False,
        server_default="false"
    )
    pdp_expiry_date = Column(Date)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())



# 7. TRUCKS
class Truck(Base):
    __tablename__ = "trucks"

    truck_id = Column(BigInteger, primary_key=True, autoincrement=True)
    company_id = Column(
        BigInteger,
        ForeignKey("companies.company_id", ondelete="RESTRICT"),
        nullable=False
    )
    registration_number = Column(String(20), nullable=False, unique=True)
    make = Column(String(100))
    model = Column(String(100))
    year = Column(SmallInteger)
    truck_type = Column(String(50), nullable=False)
    maximum_weight = Column(Numeric(10, 2))
    is_active = Column(Boolean, nullable=False, server_default="true")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())



# 8. TRUCK STOPS
class TruckStop(Base):
    __tablename__ = "truck_stops"

    truck_stop_id = Column(BigInteger, primary_key=True, autoincrement=True)
    name = Column(String(200), nullable=False)
    description = Column(Text)
    street_address = Column(String(255), nullable=False)
    city = Column(String(100), nullable=False)
    province = Column(String(100), nullable=False)
    postal_code = Column(String(10))
    latitude = Column(Numeric(10, 7))
    longitude = Column(Numeric(10, 7))
    contact_number = Column(String(20))
    total_parking_capacity = Column(Integer, nullable=False)
    approval_status = Column(
        String(20),
        nullable=False,
        server_default="pending"
    )
    is_active = Column(Boolean, nullable=False, server_default="true")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())



# 9. TRUCK STOP OPERATORS
class TruckStopOperator(Base):
    __tablename__ = "truck_stop_operators"

    operator_id = Column(BigInteger, primary_key=True, autoincrement=True)
    user_id = Column(
        BigInteger,
        ForeignKey("users.user_id", ondelete="RESTRICT"),
        nullable=False
    )
    truck_stop_id = Column(
        BigInteger,
        ForeignKey("truck_stops.truck_stop_id", ondelete="CASCADE"),
        nullable=False
    )
    operator_role = Column(String(30), server_default="manager")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "truck_stop_id",
            name="uq_truck_stop_operator"
        ),
    )



# 10. PARKING SPACES
class ParkingSpace(Base):
    __tablename__ = "parking_spaces"

    parking_space_id = Column(BigInteger, primary_key=True, autoincrement=True)
    truck_stop_id = Column(
        BigInteger,
        ForeignKey("truck_stops.truck_stop_id", ondelete="CASCADE"),
        nullable=False
    )
    space_number = Column(String(30), nullable=False)
    space_type = Column(String(50), nullable=False)
    is_active = Column(Boolean, nullable=False, server_default="true")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint(
            "truck_stop_id",
            "space_number",
            name="uq_truck_stop_space"
        ),
        UniqueConstraint(
            "parking_space_id",
            "truck_stop_id",
            name="uq_parking_space_stop"
        ),
    )



# 11. FACILITIES
class Facility(Base):
    __tablename__ = "facilities"

    facility_id = Column(BigInteger, primary_key=True, autoincrement=True)
    truck_stop_id = Column(
        BigInteger,
        ForeignKey("truck_stops.truck_stop_id", ondelete="CASCADE"),
        nullable=False
    )
    facility_name = Column(String(100), nullable=False)
    description = Column(Text)
    is_available = Column(Boolean, nullable=False, server_default="true")
    created_at = Column(DateTime(timezone=True), server_default=func.now())



# 12. BOOKINGS
class Booking(Base):
    __tablename__ = "bookings"

    booking_id = Column(BigInteger, primary_key=True, autoincrement=True)
    user_id = Column(
        BigInteger,
        ForeignKey("users.user_id", ondelete="RESTRICT"),
        nullable=False
    )
    truck_id = Column(
        BigInteger,
        ForeignKey("trucks.truck_id", ondelete="RESTRICT"),
        nullable=False
    )
    truck_stop_id = Column(BigInteger, nullable=False)
    parking_space_id = Column(BigInteger, nullable=False)
    arrival_time = Column(DateTime(timezone=True), nullable=False)
    departure_time = Column(DateTime(timezone=True), nullable=False)
    booking_status = Column(
        String(20),
        nullable=False,
        server_default="pending"
    )
    total_amount = Column(
        Numeric(10, 2),
        nullable=False,
        server_default="0"
    )
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        ForeignKeyConstraint(
            ["parking_space_id", "truck_stop_id"],
            [
                "parking_spaces.parking_space_id",
                "parking_spaces.truck_stop_id"
            ],
            name="fk_booking_parking_space"
        ),
    )



# 13. SUBSCRIPTION PLANS
class SubscriptionPlan(Base):
    __tablename__ = "subscription_plans"

    plan_id = Column(BigInteger, primary_key=True, autoincrement=True)
    plan_name = Column(String(100), nullable=False, unique=True)
    description = Column(Text)
    monthly_price = Column(Numeric(10, 2), nullable=False)
    is_active = Column(Boolean, nullable=False, server_default="true")
    created_at = Column(DateTime(timezone=True), server_default=func.now())



# 14. SUBSCRIPTIONS
class Subscription(Base):
    __tablename__ = "subscriptions"

    subscription_id = Column(BigInteger, primary_key=True, autoincrement=True)
    company_id = Column(
        BigInteger,
        ForeignKey("companies.company_id", ondelete="RESTRICT"),
        nullable=False
    )
    plan_id = Column(
        BigInteger,
        ForeignKey("subscription_plans.plan_id", ondelete="RESTRICT"),
        nullable=False
    )
    start_date = Column(Date, nullable=False)
    end_date = Column(Date)
    subscription_status = Column(
        String(20),
        nullable=False,
        server_default="pending"
    )
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())



# 15. PAYMENTS
class Payment(Base):
    __tablename__ = "payments"

    payment_id = Column(BigInteger, primary_key=True, autoincrement=True)
    subscription_id = Column(
        BigInteger,
        ForeignKey("subscriptions.subscription_id", ondelete="RESTRICT")
    )
    booking_id = Column(
        BigInteger,
        ForeignKey("bookings.booking_id", ondelete="RESTRICT")
    )
    amount = Column(Numeric(10, 2), nullable=False)
    payment_reference = Column(String(100), unique=True)
    payment_status = Column(
        String(20),
        nullable=False,
        server_default="pending"
    )
    payment_date = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())


#
# 16. NOTIFICATIONS
class Notification(Base):
    __tablename__ = "notifications"

    notification_id = Column(BigInteger, primary_key=True, autoincrement=True)
    user_id = Column(
        BigInteger,
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False
    )
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(String(50))
    is_read = Column(Boolean, nullable=False, server_default="false")
    created_at = Column(DateTime(timezone=True), server_default=func.now())



# 17. AUDIT LOGS
class AuditLog(Base):
    __tablename__ = "audit_logs"

    audit_id = Column(BigInteger, primary_key=True, autoincrement=True)
    user_id = Column(
        BigInteger,
        ForeignKey("users.user_id", ondelete="SET NULL")
    )
    action = Column(String(100), nullable=False)
    entity_type = Column(String(100), nullable=False)
    entity_id = Column(BigInteger)
    description = Column(Text)
    ip_address = Column(INET)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
