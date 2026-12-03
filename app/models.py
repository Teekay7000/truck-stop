
from datetime import datetime, date
from decimal import Decimal
from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Integer,
    Numeric,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
    text,
    func
)
from sqlalchemy.orm import Mapped, mapped_column
from geoalchemy2 import Geography

from app.database import Base


# =========================================================
# ROLES
# =========================================================

class Role(Base):
    __tablename__ = "roles"

    role_id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )
    role_name: Mapped[str] = mapped_column(
        String(50), unique=True, nullable=False
    )
    description: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )


# =========================================================
# USERS
# =========================================================

class User(Base):
    __tablename__ = "users"

    user_id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )
    first_name: Mapped[str] = mapped_column(
        String(100), nullable=False
    )
    last_name: Mapped[str] = mapped_column(
        String(100), nullable=False
    )
    email: Mapped[str] = mapped_column(
        String(255), unique=True, nullable=False
    )
    password_hash: Mapped[str] = mapped_column(
        String(255), nullable=False
    )
    phone_number: Mapped[str | None] = mapped_column(
        String(20)
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("TRUE")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )


# =========================================================
# USER ROLES
# =========================================================

class UserRole(Base):
    __tablename__ = "user_roles"

    __table_args__ = (
        UniqueConstraint("user_id", name="uq_user_single_role"),
        UniqueConstraint("user_id", "role_id", name="uq_user_role"),
    )

    user_role_id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )
    user_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False
    )
    role_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("roles.role_id", ondelete="RESTRICT"),
        nullable=False
    )
    assigned_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )


# =========================================================
# DRIVERS
# =========================================================

class Driver(Base):
    __tablename__ = "drivers"

    driver_id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )
    user_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("users.user_id", ondelete="CASCADE"),
        unique=True,
        nullable=False
    )
    licence_number: Mapped[str] = mapped_column(
        String(50), unique=True, nullable=False
    )
    licence_code: Mapped[str] = mapped_column(
        String(10), nullable=False
    )
    professional_driving_permit: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("FALSE")
    )
    pdp_expiry_date: Mapped[date | None] = mapped_column(Date)
    location_sharing_enabled: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("FALSE")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )


# =========================================================
# TRUCKS
# =========================================================

class Truck(Base):
    __tablename__ = "trucks"

    __table_args__ = (
        UniqueConstraint("truck_id", "driver_id", name="uq_truck_driver"),
        CheckConstraint(
            "year IS NULL OR year BETWEEN 1900 AND 2100",
            name="chk_truck_year"
        ),
        CheckConstraint(
            "maximum_weight IS NULL OR maximum_weight > 0",
            name="chk_truck_weight"
        ),
        CheckConstraint(
            """
            truck_type IN (
                'heavy_truck',
                'articulated_truck',
                'rigid_truck',
                'superlink',
                'tanker',
                'refrigerated_truck',
                'flatbed'
            )
            """,
            name="chk_truck_type"
        )
    )

    truck_id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )
    driver_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("drivers.driver_id", ondelete="CASCADE"),
        nullable=False
    )
    registration_number: Mapped[str] = mapped_column(
        String(20), unique=True, nullable=False
    )
    make: Mapped[str | None] = mapped_column(String(100))
    model: Mapped[str | None] = mapped_column(String(100))
    year: Mapped[int | None] = mapped_column(SmallInteger)
    truck_type: Mapped[str] = mapped_column(
        String(50), nullable=False
    )
    maximum_weight: Mapped[Decimal | None] = mapped_column(
        Numeric(10, 2)
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("TRUE")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )


# =========================================================
# TRUCK STOPS
# =========================================================

class TruckStop(Base):
    __tablename__ = "truck_stops"

    __table_args__ = (
        CheckConstraint(
            """
            approval_status IN ('pending', 'approved', 'rejected')
            """,
            name="chk_truck_stop_status"
        ),
        CheckConstraint(
            """
            province IN (
                'Gauteng',
                'North West',
                'Free State',
                'Northern Cape',
                'KwaZulu-Natal',
                'Eastern Cape',
                'Western Cape',
                'Limpopo',
                'Mpumalanga'
            )
            """,
            name="chk_truck_stop_province"
        ),
        Index(
            "idx_truck_stops_location",
            "location",
            postgresql_using="gist"
        ),
        Index(
            "idx_truck_stops_approval",
            "approval_status",
            "is_active"
        )
    )

    truck_stop_id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )
    name: Mapped[str] = mapped_column(
        String(200), nullable=False
    )
    description: Mapped[str | None] = mapped_column(Text)
    street_address: Mapped[str] = mapped_column(
        String(255), nullable=False
    )
    city: Mapped[str] = mapped_column(
        String(100), nullable=False
    )
    province: Mapped[str] = mapped_column(
        String(100), nullable=False
    )
    postal_code: Mapped[str | None] = mapped_column(String(10))
    location = mapped_column(
        Geography(geometry_type="POINT", srid=4326),
        nullable=False
    )
    contact_number: Mapped[str | None] = mapped_column(String(20))
    approval_status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'pending'")
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("TRUE")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )


# =========================================================
# TRUCK STOP OPERATORS
# =========================================================

class TruckStopOperator(Base):
    __tablename__ = "truck_stop_operators"

    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "truck_stop_id",
            name="uq_operator_stop"
        ),
    )

    operator_id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )
    user_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("users.user_id", ondelete="RESTRICT"),
        nullable=False
    )
    truck_stop_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("truck_stops.truck_stop_id", ondelete="CASCADE"),
        nullable=False
    )
    operator_role: Mapped[str] = mapped_column(
        String(30), nullable=False, server_default=text("'manager'")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )


# =========================================================
# PARKING SPACES
# =========================================================

class ParkingSpace(Base):
    __tablename__ = "parking_spaces"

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

    parking_space_id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )
    truck_stop_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("truck_stops.truck_stop_id", ondelete="CASCADE"),
        nullable=False
    )
    space_number: Mapped[str] = mapped_column(
        String(30), nullable=False
    )
    space_type: Mapped[str] = mapped_column(
        String(50), nullable=False
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("TRUE")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )


# =========================================================
# FACILITIES
# =========================================================

class Facility(Base):
    __tablename__ = "facilities"

    __table_args__ = (
        CheckConstraint(
            """
            facility_type IN (
                'controlled_access_parking',
                'security_personnel',
                'surveillance',
                'lighting',
                'perimeter_protection',
                'accommodation',
                'sleeping_facilities',
                'restaurant',
                'food_services',
                'bathrooms',
                'showers',
                'driver_rest_area',
                'other'
            )
            """,
            name="chk_facility_type"
        ),
        Index("idx_facilities_truck_stop", "truck_stop_id")
    )

    facility_id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )
    truck_stop_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("truck_stops.truck_stop_id", ondelete="CASCADE"),
        nullable=False
    )
    facility_type: Mapped[str] = mapped_column(
        String(50), nullable=False
    )
    facility_name: Mapped[str] = mapped_column(
        String(100), nullable=False
    )
    description: Mapped[str | None] = mapped_column(Text)
    is_available: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("TRUE")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )


# =========================================================
# BOOKINGS
# =========================================================

class Booking(Base):
    __tablename__ = "bookings"

    __table_args__ = (
        ForeignKeyConstraint(
            ["truck_id", "driver_id"],
            ["trucks.truck_id", "trucks.driver_id"],
            name="fk_booking_driver_truck"
        ),
        ForeignKeyConstraint(
            ["parking_space_id", "truck_stop_id"],
            [
                "parking_spaces.parking_space_id",
                "parking_spaces.truck_stop_id"
            ],
            name="fk_booking_parking_space"
        ),
        CheckConstraint(
            "departure_time > arrival_time",
            name="chk_booking_dates"
        ),
        CheckConstraint(
            "total_amount >= 0",
            name="chk_booking_amount"
        ),
        CheckConstraint(
            """
            booking_status IN (
                'pending',
                'confirmed',
                'cancelled',
                'completed'
            )
            """,
            name="chk_booking_status"
        ),
        Index("idx_bookings_driver", "driver_id"),
        Index("idx_bookings_truck", "truck_id"),
        Index("idx_bookings_stop", "truck_stop_id"),
        Index("idx_bookings_status", "booking_status"),
        Index("idx_bookings_arrival", "arrival_time")
    )

    booking_id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )
    driver_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("drivers.driver_id", ondelete="RESTRICT"),
        nullable=False
    )
    truck_id: Mapped[int] = mapped_column(
        BigInteger, nullable=False
    )
    truck_stop_id: Mapped[int] = mapped_column(
        BigInteger, nullable=False
    )
    parking_space_id: Mapped[int] = mapped_column(
        BigInteger, nullable=False
    )
    arrival_time: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    departure_time: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    booking_status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'pending'")
    )
    total_amount: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), nullable=False, server_default=text("0")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )


# =========================================================
# PAYMENTS
# =========================================================

class Payment(Base):
    __tablename__ = "payments"

    __table_args__ = (
        CheckConstraint("amount > 0", name="chk_payment_amount"),
        CheckConstraint(
            """
            payment_status IN (
                'pending',
                'successful',
                'failed',
                'refunded'
            )
            """,
            name="chk_payment_status"
        ),
        Index("idx_payments_booking", "booking_id")
    )

    payment_id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )
    booking_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("bookings.booking_id", ondelete="RESTRICT"),
        nullable=False
    )
    amount: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), nullable=False
    )
    payment_reference: Mapped[str | None] = mapped_column(
        String(100), unique=True
    )
    payment_status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'pending'")
    )
    payment_date: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True)
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )


# =========================================================
# DRIVER CURRENT LOCATION
# =========================================================

class DriverCurrentLocation(Base):
    __tablename__ = "driver_current_locations"

    __table_args__ = (
        CheckConstraint(
            "accuracy_metres IS NULL OR accuracy_metres >= 0",
            name="chk_location_accuracy"
        ),
        CheckConstraint(
            "speed_kmh IS NULL OR speed_kmh >= 0",
            name="chk_location_speed"
        ),
        CheckConstraint(
            "heading IS NULL OR heading BETWEEN 0 AND 360",
            name="chk_location_heading"
        ),
        Index(
            "idx_driver_current_location",
            "location",
            postgresql_using="gist"
        )
    )

    driver_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("drivers.driver_id", ondelete="CASCADE"),
        primary_key=True
    )
    location = mapped_column(
        Geography(geometry_type="POINT", srid=4326),
        nullable=False
    )
    accuracy_metres: Mapped[Decimal | None] = mapped_column(
        Numeric(8, 2)
    )
    speed_kmh: Mapped[Decimal | None] = mapped_column(
        Numeric(8, 2)
    )
    heading: Mapped[Decimal | None] = mapped_column(
        Numeric(6, 2)
    )
    recorded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )


# =========================================================
# PROVINCE SEARCH ANCHORS
# =========================================================

class ProvinceSearchAnchor(Base):
    __tablename__ = "province_search_anchors"

    anchor_id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )
    province: Mapped[str] = mapped_column(
        String(100), unique=True, nullable=False
    )
    anchor_name: Mapped[str] = mapped_column(
        String(100), nullable=False
    )
    location = mapped_column(
        Geography(geometry_type="POINT", srid=4326),
        nullable=False
    )
    purpose: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )


# =========================================================
# NOTIFICATIONS
# =========================================================

class Notification(Base):
    __tablename__ = "notifications"

    __table_args__ = (
        Index(
            "idx_notifications_user",
            "user_id",
            "is_read",
            "created_at"
        ),
    )

    notification_id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )
    user_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False
    )
    title: Mapped[str] = mapped_column(
        String(200), nullable=False
    )
    message: Mapped[str] = mapped_column(
        Text, nullable=False
    )
    notification_type: Mapped[str | None] = mapped_column(
        String(50)
    )
    is_read: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("FALSE")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )


# =========================================================
# AUDIT LOGS
# =========================================================

class AuditLog(Base):
    __tablename__ = "audit_logs"

    __table_args__ = (
        Index("idx_audit_logs_user", "user_id"),
        Index("idx_audit_logs_created", "created_at")
    )

    audit_id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )
    user_id: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey("users.user_id", ondelete="SET NULL")
    )
    action: Mapped[str] = mapped_column(
        String(100), nullable=False
    )
    entity_type: Mapped[str] = mapped_column(
        String(100), nullable=False
    )
    entity_id: Mapped[int | None] = mapped_column(BigInteger)
    description: Mapped[str | None] = mapped_column(Text)
    ip_address: Mapped[str | None] = mapped_column(String(45))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )
