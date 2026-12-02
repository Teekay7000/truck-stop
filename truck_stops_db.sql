SELECT current_database(), current_user,
       version();

-- TABLE: roles
-- PURPOSE: Stores the roles available on the platform.
CREATE TABLE roles (
    role_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    role_name VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Insert default platform roles
INSERT INTO roles (role_name, description)
VALUES
    ('system_admin', 'Full platform access'),
    ('company_admin', 'Manages a trucking company'),
    ('fleet_manager', 'Manages company trucks and drivers'),
    ('driver', 'Uses the platform for bookings'),
    ('truck_stop_operator', 'Manages truck-stop operations');


-- TABLE: users
-- PURPOSE: Stores platform user information.

CREATE TABLE users (
    user_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    firebase_uid VARCHAR(128) NOT NULL UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone_number VARCHAR(20),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- TABLE: user_roles
-- PURPOSE: Assigns platform-level roles to users.
CREATE TABLE user_roles (
    user_role_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES roles(role_id) ON DELETE RESTRICT,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT uq_user_role UNIQUE (user_id, role_id)
);


-- TABLE: companies
-- PURPOSE: Stores registered trucking companies.
CREATE TABLE companies (
    company_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    company_name VARCHAR(200) NOT NULL,
    registration_number VARCHAR(50) UNIQUE,
    email VARCHAR(255) UNIQUE,
    phone_number VARCHAR(20),
    address TEXT,
    verification_status VARCHAR(30) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT chk_company_verification_status
        CHECK (verification_status IN ('pending', 'verified', 'rejected'))
);


-- TABLE: company_users
-- PURPOSE: Links users to companies and defines
-- their roles and membership status.
CREATE TABLE company_users (
    company_user_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    company_id BIGINT NOT NULL REFERENCES companies(company_id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    company_role VARCHAR(30) NOT NULL,
    membership_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    joined_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT uq_company_user UNIQUE (company_id, user_id),
	CONSTRAINT chk_company_role
        CHECK (company_role IN ('company_admin', 'fleet_manager', 'driver')),
	CONSTRAINT chk_membership_status
        CHECK (membership_status IN ('active', 'pending', 'suspended'))
);


-- TABLE: drivers
-- PURPOSE: Stores professional driver details.
CREATE TABLE drivers (
    driver_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
    licence_number VARCHAR(50) NOT NULL UNIQUE,
    licence_code VARCHAR(10) NOT NULL,
    professional_driving_permit BOOLEAN NOT NULL DEFAULT FALSE,
    pdp_expiry_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- TABLE: trucks
-- PURPOSE: Stores trucks registered to companies.
-- Each truck belongs to one company.
CREATE TABLE trucks (
    truck_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    company_id BIGINT NOT NULL REFERENCES companies(company_id) ON DELETE RESTRICT,
    registration_number VARCHAR(20) NOT NULL UNIQUE,
    make VARCHAR(100),
    model VARCHAR(100),
    year SMALLINT,
    truck_type VARCHAR(50) NOT NULL,
    maximum_weight NUMERIC(10,2),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT chk_truck_year
        CHECK (year IS NULL OR year BETWEEN 1900 AND 2100),
	CONSTRAINT chk_truck_weight
        CHECK (maximum_weight IS NULL OR maximum_weight > 0),
	CONSTRAINT chk_truck_type
        CHECK (truck_type IN (
            'heavy_truck',
            'articulated_truck',
            'rigid_truck',
            'superlink',
            'tanker',
            'refrigerated_truck',
            'flatbed'
        ))
);


-- TABLE: truck_stops
-- PURPOSE: Stores registered truck-stop facilities.
CREATE TABLE truck_stops (
    truck_stop_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    street_address VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    province VARCHAR(100) NOT NULL,
    postal_code VARCHAR(10),
    latitude NUMERIC(10,7),
    longitude NUMERIC(10,7),
    contact_number VARCHAR(20),
    total_parking_capacity INTEGER NOT NULL,
    approval_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT chk_parking_capacity
        CHECK (total_parking_capacity >= 0),
	CONSTRAINT chk_truck_stop_status
        CHECK (approval_status IN ('pending', 'approved', 'rejected')),
	CONSTRAINT chk_latitude
        CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
	CONSTRAINT chk_longitude
        CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180)
);


-- TABLE: truck_stop_operators
-- PURPOSE: Links users to truck stops they manage.
CREATE TABLE truck_stop_operators (
    operator_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    truck_stop_id BIGINT NOT NULL REFERENCES truck_stops(truck_stop_id) ON DELETE CASCADE,
    operator_role VARCHAR(30) NOT NULL DEFAULT 'manager',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_truck_stop_operator UNIQUE (user_id, truck_stop_id)
);


-- TABLE: parking_spaces
-- PURPOSE: Stores individual parking spaces at
-- each registered truck stop.
CREATE TABLE parking_spaces (
    parking_space_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    truck_stop_id BIGINT NOT NULL REFERENCES truck_stops(truck_stop_id) ON DELETE CASCADE,
    space_number VARCHAR(30) NOT NULL,
    space_type VARCHAR(50) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_truck_stop_space UNIQUE (truck_stop_id, space_number)
);


-- TABLE: facilities
-- PURPOSE: Stores available facilities at each
-- truck stop.
CREATE TABLE facilities (
    facility_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    truck_stop_id BIGINT NOT NULL REFERENCES truck_stops(truck_stop_id) ON DELETE CASCADE,
    facility_name VARCHAR(100) NOT NULL,
    description TEXT,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- TABLE: bookings
-- PURPOSE: Stores truck parking reservations.
-- Enable GiST support for preventing overlapping bookings
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Ensure parking spaces can be referenced together with their truck stop
ALTER TABLE parking_spaces
ADD CONSTRAINT uq_parking_space_stop
UNIQUE (parking_space_id, truck_stop_id);

CREATE TABLE bookings (
    booking_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    truck_id BIGINT NOT NULL REFERENCES trucks(truck_id) ON DELETE RESTRICT,
    truck_stop_id BIGINT NOT NULL,
    parking_space_id BIGINT NOT NULL,
    arrival_time TIMESTAMPTZ NOT NULL,
    departure_time TIMESTAMPTZ NOT NULL,
    booking_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    total_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT fk_booking_parking_space
    FOREIGN KEY (parking_space_id, truck_stop_id)
    REFERENCES parking_spaces(parking_space_id, truck_stop_id),
	CONSTRAINT chk_booking_dates
    CHECK (departure_time > arrival_time),
	CONSTRAINT chk_booking_amount
    CHECK (total_amount >= 0),
	CONSTRAINT chk_booking_status
    CHECK (booking_status IN ('pending', 'confirmed', 'cancelled', 'completed')),
	CONSTRAINT ex_booking_no_overlap
    EXCLUDE USING GIST (
        parking_space_id WITH =,
        tstzrange(arrival_time, departure_time, '[)') WITH &&
    )
    WHERE (booking_status IN ('pending', 'confirmed'))
);


-- TABLE: subscription_plans
-- PURPOSE: Stores available company subscription plans.
CREATE TABLE subscription_plans (
    plan_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    plan_name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    monthly_price NUMERIC(10,2) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT chk_plan_price
    CHECK (monthly_price >= 0)
);


-- TABLE: subscriptions
-- PURPOSE: Tracks company subscriptions.
CREATE TABLE subscriptions (
    subscription_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    company_id BIGINT NOT NULL REFERENCES companies(company_id) ON DELETE RESTRICT,
    plan_id BIGINT NOT NULL REFERENCES subscription_plans(plan_id) ON DELETE RESTRICT,
    start_date DATE NOT NULL,
    end_date DATE,
    subscription_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT chk_subscription_dates
    CHECK (end_date IS NULL OR end_date >= start_date),
	CONSTRAINT chk_subscription_status
    CHECK (subscription_status IN ('pending', 'active', 'cancelled', 'expired', 'suspended'))
);


-- TABLE: payments
-- PURPOSE: Records subscription and booking payments.
-- A payment must belong to either a subscription
-- or a booking, but never both.
CREATE TABLE payments (
    payment_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    subscription_id BIGINT REFERENCES subscriptions(subscription_id) ON DELETE RESTRICT,
    booking_id BIGINT REFERENCES bookings(booking_id) ON DELETE RESTRICT,
    amount NUMERIC(10,2) NOT NULL,
    payment_reference VARCHAR(100) UNIQUE,
    payment_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    payment_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT chk_payment_amount
	CHECK (amount > 0),
	CONSTRAINT chk_payment_source
    CHECK (
        (subscription_id IS NOT NULL AND booking_id IS NULL)
        OR
        (subscription_id IS NULL AND booking_id IS NOT NULL)
    ),
	CONSTRAINT chk_payment_status
    CHECK (payment_status IN ('pending', 'successful', 'failed', 'refunded'))
);


-- TABLE: notifications
-- PURPOSE: Stores notifications sent to users.
CREATE TABLE notifications (
    notification_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    notification_type VARCHAR(50),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- TABLE: audit_logs
-- PURPOSE: Records important platform activities
-- for security, monitoring and accountability.
CREATE TABLE audit_logs (
    audit_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT REFERENCES users(user_id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id BIGINT,
    description TEXT,
    ip_address INET,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- List all tables in the public schema
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_type = 'BASE TABLE'
ORDER BY table_name;


-- INDEXES
-- PURPOSE: Improve query performance for
-- frequently accessed foreign keys and fields.
CREATE INDEX idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX idx_user_roles_role_id ON user_roles(role_id);

CREATE INDEX idx_company_users_company_id ON company_users(company_id);
CREATE INDEX idx_company_users_user_id ON company_users(user_id);

CREATE INDEX idx_trucks_company_id ON trucks(company_id);

CREATE INDEX idx_truck_stop_operators_user_id ON truck_stop_operators(user_id);
CREATE INDEX idx_truck_stop_operators_stop_id ON truck_stop_operators(truck_stop_id);

CREATE INDEX idx_parking_spaces_truck_stop_id ON parking_spaces(truck_stop_id);

CREATE INDEX idx_facilities_truck_stop_id ON facilities(truck_stop_id);

CREATE INDEX idx_bookings_user_id ON bookings(user_id);
CREATE INDEX idx_bookings_truck_id ON bookings(truck_id);
CREATE INDEX idx_bookings_truck_stop_id ON bookings(truck_stop_id);
CREATE INDEX idx_bookings_status ON bookings(booking_status);
CREATE INDEX idx_bookings_arrival_time ON bookings(arrival_time);



CREATE INDEX idx_subscriptions_company_id ON subscriptions(company_id);
CREATE INDEX idx_subscriptions_plan_id ON subscriptions(plan_id);

CREATE INDEX idx_payments_subscription_id ON payments(subscription_id);
CREATE INDEX idx_payments_booking_id ON payments(booking_id);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);

CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);


-- VERIFY: FOREIGN KEY RELATIONSHIPS
SELECT
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS referenced_table,
    ccu.column_name AS referenced_column
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.constraint_schema = kcu.constraint_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.constraint_schema = tc.constraint_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
AND tc.constraint_schema = 'public'
ORDER BY tc.table_name, kcu.column_name;


-- VERIFY: PRIMARY KEYS, UNIQUE AND CHECK CONSTRAINTS
SELECT
    tc.table_name,
    tc.constraint_name,
    tc.constraint_type
FROM information_schema.table_constraints tc
WHERE tc.constraint_schema = 'public'
ORDER BY tc.table_name, tc.constraint_type;


-- VERIFY: BOOKING OVERLAP CONSTRAINT
SELECT
    conname,
    pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'bookings'::regclass
AND contype = 'x';


-- VERIFY: DATABASE INDEXES
SELECT
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

ALTER TABLE users
DROP COLUMN firebase_uid;

-- Add password_hash as nullable temporarily.
ALTER TABLE users
ADD COLUMN password_hash VARCHAR(255);

-- Existing test account: assign a temporary placeholder.
UPDATE users
SET password_hash = 'TEMPORARY_HASH_REPLACE_BEFORE_LOGIN'
WHERE password_hash IS NULL;

-- Make password_hash mandatory.
ALTER TABLE users
ALTER COLUMN password_hash SET NOT NULL;

INSERT INTO user_roles (user_id, role_id)
SELECT 4, role_id
FROM roles
WHERE role_name = 'system_admin'
ON CONFLICT DO NOTHING;

SELECT u.user_id, u.email, r.role_name
FROM users u
JOIN user_roles ur ON u.user_id = ur.user_id
JOIN roles r ON ur.role_id = r.role_id
WHERE u.user_id = 4;

--Testing if user exist 
SELECT
    user_id,
    first_name,
    last_name,
    email,
    password_hash,
    is_active,
    created_at
FROM users
ORDER BY user_id DESC
LIMIT 5;
