
-- Truck Stop Network database
-- PostgreSQL schema
-- Supported roles: driver and system_admin
--
-- Create the database separately before running this script.
-- Connect to truck_stops_db before executing.
-- This script does not delete existing tables or records.
-- Run once when setting up a new database.

BEGIN;

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 1. Platform roles

CREATE TABLE roles (
    role_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    role_name VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_platform_role
        CHECK (role_name IN ('driver', 'system_admin'))
);

INSERT INTO roles (role_name, description)
VALUES
    ('driver', 'Registers trucks, finds truck stops and makes bookings'),
    ('system_admin', 'Full platform access and management');

-- 2. User accounts

CREATE TABLE users (
    user_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX uq_users_email_lower
    ON users (LOWER(email));

-- 3. User roles
-- Each account can have one platform role.

CREATE TABLE user_roles (
    user_role_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE
        REFERENCES users(user_id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL
        REFERENCES roles(role_id) ON DELETE RESTRICT,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_user_roles_role_id
    ON user_roles(role_id);

-- 4. Companies
-- Drivers can register independently without joining a company.

CREATE TABLE companies (
    company_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    company_name VARCHAR(200) NOT NULL,
    registration_number VARCHAR(50),
    email VARCHAR(255),
    phone_number VARCHAR(20),
    address TEXT,
    verification_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_company_verification
        CHECK (verification_status IN ('pending', 'verified', 'rejected'))
);

CREATE UNIQUE INDEX uq_companies_registration_number
    ON companies (LOWER(registration_number))
    WHERE registration_number IS NOT NULL;

CREATE INDEX idx_companies_verification_status
    ON companies(verification_status);

-- 5. Driver profiles

CREATE TABLE drivers (
    driver_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE
        REFERENCES users(user_id) ON DELETE CASCADE,
    company_id BIGINT
        REFERENCES companies(company_id) ON DELETE SET NULL,
    licence_number VARCHAR(50) NOT NULL UNIQUE,
    licence_code VARCHAR(10) NOT NULL,
    professional_driving_permit BOOLEAN NOT NULL DEFAULT FALSE,
    pdp_expiry_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_drivers_company_id
    ON drivers(company_id);

-- 6. Registered trucks
-- Each truck is assigned to one driver. Company details are optional.

CREATE TABLE trucks (
    truck_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    driver_id BIGINT NOT NULL
        REFERENCES drivers(driver_id) ON DELETE RESTRICT,
    company_id BIGINT
        REFERENCES companies(company_id) ON DELETE SET NULL,
    registration_number VARCHAR(20) NOT NULL,
    make VARCHAR(100) NOT NULL,
    model VARCHAR(100) NOT NULL,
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
        )),
    CONSTRAINT uq_driver_truck
        UNIQUE (driver_id, truck_id)
);

CREATE UNIQUE INDEX uq_trucks_registration_number_lower
    ON trucks (LOWER(registration_number));

CREATE INDEX idx_trucks_driver_id
    ON trucks(driver_id);

CREATE INDEX idx_trucks_company_id
    ON trucks(company_id);

-- 7. Driver locations
-- Stores the latest GPS location shared by each driver.

CREATE TABLE driver_locations (
    driver_location_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    driver_id BIGINT NOT NULL UNIQUE
        REFERENCES drivers(driver_id) ON DELETE CASCADE,
    latitude NUMERIC(10,7) NOT NULL,
    longitude NUMERIC(10,7) NOT NULL,
    location_updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_driver_latitude
        CHECK (latitude BETWEEN -90 AND 90),
    CONSTRAINT chk_driver_longitude
        CHECK (longitude BETWEEN -180 AND 180)
);

CREATE INDEX idx_driver_locations_coordinates
    ON driver_locations(latitude, longitude);

-- 8. Truck stops
-- Administrators manage truck stops and their approval status.

CREATE TABLE truck_stops (
    truck_stop_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    address VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    province VARCHAR(100) NOT NULL,
    postal_code VARCHAR(10),
    latitude NUMERIC(10,7) NOT NULL,
    longitude NUMERIC(10,7) NOT NULL,
    contact_number VARCHAR(20),
    total_parking_capacity INTEGER NOT NULL,
    approval_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_truck_stop_capacity
        CHECK (total_parking_capacity >= 0),
    CONSTRAINT chk_truck_stop_approval
        CHECK (approval_status IN ('pending', 'approved', 'rejected')),
    CONSTRAINT chk_stop_latitude
        CHECK (latitude BETWEEN -90 AND 90),
    CONSTRAINT chk_stop_longitude
        CHECK (longitude BETWEEN -180 AND 180)
);

CREATE INDEX idx_truck_stops_coordinates
    ON truck_stops(latitude, longitude);

CREATE INDEX idx_truck_stops_status
    ON truck_stops(approval_status, is_active);

CREATE INDEX idx_truck_stops_city_province
    ON truck_stops(city, province);

-- 9. Parking spaces
-- Each parking space belongs to a specific truck stop.

CREATE TABLE parking_spaces (
    parking_space_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    truck_stop_id BIGINT NOT NULL
        REFERENCES truck_stops(truck_stop_id) ON DELETE RESTRICT,
    space_number VARCHAR(30) NOT NULL,
    space_type VARCHAR(50) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_truck_stop_space
        UNIQUE (truck_stop_id, space_number),
    CONSTRAINT uq_parking_space_stop
        UNIQUE (parking_space_id, truck_stop_id)
);

CREATE INDEX idx_parking_spaces_stop
    ON parking_spaces(truck_stop_id);

CREATE INDEX idx_parking_spaces_active
    ON parking_spaces(truck_stop_id, is_active);

-- 10. Bookings
-- Drivers book parking spaces directly without operator approval.
-- The exclusion constraint prevents overlapping bookings.

CREATE TABLE bookings (
    booking_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    driver_id BIGINT NOT NULL,
    truck_id BIGINT NOT NULL,
    truck_stop_id BIGINT NOT NULL,
    parking_space_id BIGINT NOT NULL,
    arrival_time TIMESTAMPTZ NOT NULL,
    departure_time TIMESTAMPTZ NOT NULL,
    booking_status VARCHAR(20) NOT NULL DEFAULT 'confirmed',
    total_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
    checked_in_at TIMESTAMPTZ,
    checked_out_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_booking_driver_truck
        FOREIGN KEY (driver_id, truck_id)
        REFERENCES trucks(driver_id, truck_id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_booking_parking_space
        FOREIGN KEY (parking_space_id, truck_stop_id)
        REFERENCES parking_spaces(parking_space_id, truck_stop_id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_booking_dates
        CHECK (departure_time > arrival_time),
    CONSTRAINT chk_booking_amount
        CHECK (total_amount >= 0),
    CONSTRAINT chk_booking_status
        CHECK (booking_status IN (
            'pending',
            'confirmed',
            'checked_in',
            'completed',
            'cancelled',
            'expired'
        )),
    CONSTRAINT chk_booking_checkin
        CHECK (
            checked_in_at IS NULL
            OR checked_in_at >= arrival_time
        ),
    CONSTRAINT chk_booking_checkout
        CHECK (
            checked_out_at IS NULL
            OR checked_in_at IS NOT NULL
        ),
    CONSTRAINT uq_booking_order_reference
        UNIQUE (booking_id, driver_id, truck_stop_id),
    CONSTRAINT ex_booking_no_overlap
        EXCLUDE USING GIST (
            parking_space_id WITH =,
            tstzrange(arrival_time, departure_time, '[)') WITH &&
        )
        WHERE (booking_status IN ('pending', 'confirmed', 'checked_in'))
);

CREATE INDEX idx_bookings_driver
    ON bookings(driver_id);

CREATE INDEX idx_bookings_truck
    ON bookings(truck_id);

CREATE INDEX idx_bookings_stop
    ON bookings(truck_stop_id);

CREATE INDEX idx_bookings_parking_space
    ON bookings(parking_space_id);

CREATE INDEX idx_bookings_status
    ON bookings(booking_status);

CREATE INDEX idx_bookings_dates
    ON bookings(arrival_time, departure_time);

-- 11. Truck stop facilities
-- Examples include showers, toilets, restaurants and Wi-Fi.

CREATE TABLE facilities (
    facility_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    truck_stop_id BIGINT NOT NULL
        REFERENCES truck_stops(truck_stop_id) ON DELETE RESTRICT,
    facility_name VARCHAR(100) NOT NULL,
    description TEXT,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_stop_facility
        UNIQUE (truck_stop_id, facility_name)
);

CREATE INDEX idx_facilities_stop
    ON facilities(truck_stop_id);

-- 12. Truck stop services
-- Services can be purchased by drivers.

CREATE TABLE services (
    service_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    truck_stop_id BIGINT NOT NULL
        REFERENCES truck_stops(truck_stop_id) ON DELETE RESTRICT,
    service_name VARCHAR(150) NOT NULL,
    description TEXT,
    price NUMERIC(10,2) NOT NULL,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_service_price
        CHECK (price >= 0),
    CONSTRAINT uq_stop_service
        UNIQUE (truck_stop_id, service_name),
    CONSTRAINT uq_service_stop_reference
        UNIQUE (service_id, truck_stop_id)
);

CREATE INDEX idx_services_stop
    ON services(truck_stop_id);

CREATE INDEX idx_services_available
    ON services(truck_stop_id, is_available);

-- 13. Service orders
-- A driver can place an order at a truck stop.
-- An order can optionally be linked to a booking.

CREATE TABLE service_orders (
    service_order_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    driver_id BIGINT NOT NULL
        REFERENCES drivers(driver_id) ON DELETE RESTRICT,
    truck_stop_id BIGINT NOT NULL
        REFERENCES truck_stops(truck_stop_id) ON DELETE RESTRICT,
    booking_id BIGINT,
    order_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    total_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_service_order_status
        CHECK (order_status IN (
            'pending',
            'processing',
            'confirmed',
            'completed',
            'cancelled'
        )),
    CONSTRAINT chk_service_order_amount
        CHECK (total_amount >= 0),
    CONSTRAINT fk_service_order_booking_owner
        FOREIGN KEY (booking_id, driver_id, truck_stop_id)
        REFERENCES bookings(booking_id, driver_id, truck_stop_id)
        ON DELETE RESTRICT,
    CONSTRAINT uq_service_order_stop_reference
        UNIQUE (service_order_id, truck_stop_id)
);

CREATE INDEX idx_service_orders_driver
    ON service_orders(driver_id);

CREATE INDEX idx_service_orders_stop
    ON service_orders(truck_stop_id);

CREATE INDEX idx_service_orders_booking
    ON service_orders(booking_id);

CREATE INDEX idx_service_orders_status
    ON service_orders(order_status);

-- 14. Service order items
-- Stores the services included in each order.
-- The unit price records the price at the time of purchase.

CREATE TABLE service_order_items (
    service_order_item_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    service_order_id BIGINT NOT NULL,
    truck_stop_id BIGINT NOT NULL,
    service_id BIGINT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price NUMERIC(10,2) NOT NULL,
    subtotal NUMERIC(10,2) NOT NULL,
    CONSTRAINT fk_order_item_order_stop
        FOREIGN KEY (service_order_id, truck_stop_id)
        REFERENCES service_orders(service_order_id, truck_stop_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_order_item_service_stop
        FOREIGN KEY (service_id, truck_stop_id)
        REFERENCES services(service_id, truck_stop_id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_service_quantity
        CHECK (quantity > 0),
    CONSTRAINT chk_service_unit_price
        CHECK (unit_price >= 0),
    CONSTRAINT chk_service_subtotal
        CHECK (subtotal >= 0),
    CONSTRAINT chk_service_item_calculation
        CHECK (subtotal = quantity * unit_price)
);

CREATE INDEX idx_service_order_items_order
    ON service_order_items(service_order_id);

CREATE INDEX idx_service_order_items_service
    ON service_order_items(service_id);

-- 15. Payments
-- Each payment is linked to either a booking or a service order.

CREATE TABLE payments (
    payment_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id BIGINT
        REFERENCES bookings(booking_id) ON DELETE RESTRICT,
    service_order_id BIGINT
        REFERENCES service_orders(service_order_id) ON DELETE RESTRICT,
    amount NUMERIC(10,2) NOT NULL,
    payment_reference VARCHAR(100) UNIQUE,
    payment_method VARCHAR(30),
    payment_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    payment_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_payment_amount
        CHECK (amount > 0),
    CONSTRAINT chk_payment_source
        CHECK (
            (booking_id IS NOT NULL AND service_order_id IS NULL)
            OR
            (booking_id IS NULL AND service_order_id IS NOT NULL)
        ),
    CONSTRAINT chk_payment_status
        CHECK (payment_status IN (
            'pending',
            'paid',
            'failed',
            'refunded'
        ))
);

CREATE INDEX idx_payments_booking
    ON payments(booking_id);

CREATE INDEX idx_payments_service_order
    ON payments(service_order_id);

CREATE INDEX idx_payments_status
    ON payments(payment_status);

-- 16. User notifications

CREATE TABLE notifications (
    notification_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL
        REFERENCES users(user_id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_notifications_user
    ON notifications(user_id);

CREATE INDEX idx_notifications_user_unread
    ON notifications(user_id, is_read);

CREATE INDEX idx_notifications_created
    ON notifications(created_at);

-- 17. Audit logs
-- Records actions performed on the platform.

CREATE TABLE audit_logs (
    audit_log_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT
        REFERENCES users(user_id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id BIGINT,
    description TEXT,
    ip_address INET,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_logs_user
    ON audit_logs(user_id);

CREATE INDEX idx_audit_logs_created
    ON audit_logs(created_at DESC);

CREATE INDEX idx_audit_logs_entity
    ON audit_logs(entity_type, entity_id);

-- 18. Automatically update modification timestamps

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_companies_updated_at
BEFORE UPDATE ON companies
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_drivers_updated_at
BEFORE UPDATE ON drivers
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_trucks_updated_at
BEFORE UPDATE ON trucks
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_truck_stops_updated_at
BEFORE UPDATE ON truck_stops
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_services_updated_at
BEFORE UPDATE ON services
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_bookings_updated_at
BEFORE UPDATE ON bookings
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_service_orders_updated_at
BEFORE UPDATE ON service_orders
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 19. Check parking capacity before adding spaces

CREATE OR REPLACE FUNCTION enforce_parking_space_capacity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    stop_capacity INTEGER;
    existing_spaces INTEGER;
BEGIN
    IF TG_OP = 'INSERT' THEN
        SELECT total_parking_capacity
        INTO stop_capacity
        FROM truck_stops
        WHERE truck_stop_id = NEW.truck_stop_id
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Truck stop % does not exist', NEW.truck_stop_id;
        END IF;

        SELECT COUNT(*)::INTEGER
        INTO existing_spaces
        FROM parking_spaces
        WHERE truck_stop_id = NEW.truck_stop_id;

        IF existing_spaces >= stop_capacity THEN
            RAISE EXCEPTION
                'Truck stop % has reached its parking capacity of %',
                NEW.truck_stop_id, stop_capacity;
        END IF;

        RETURN NEW;
    END IF;

    IF TG_OP = 'UPDATE' AND NEW.truck_stop_id <> OLD.truck_stop_id THEN
        RAISE EXCEPTION
            'Moving a parking space to another truck stop is not allowed; deactivate it and create a new space instead';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_enforce_parking_space_capacity
BEFORE INSERT OR UPDATE OF truck_stop_id ON parking_spaces
FOR EACH ROW EXECUTE FUNCTION enforce_parking_space_capacity();

-- Prevent capacity from being reduced below the existing number of spaces.

CREATE OR REPLACE FUNCTION enforce_truck_stop_capacity_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    existing_spaces INTEGER;
BEGIN
    IF NEW.total_parking_capacity < OLD.total_parking_capacity THEN
        PERFORM 1
        FROM truck_stops
        WHERE truck_stop_id = OLD.truck_stop_id
        FOR UPDATE;

        SELECT COUNT(*)::INTEGER
        INTO existing_spaces
        FROM parking_spaces
        WHERE truck_stop_id = OLD.truck_stop_id;

        IF existing_spaces > NEW.total_parking_capacity THEN
            RAISE EXCEPTION
                'Capacity cannot be reduced below the number of existing parking spaces (%)',
                existing_spaces;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_enforce_truck_stop_capacity_update
BEFORE UPDATE OF total_parking_capacity ON truck_stops
FOR EACH ROW EXECUTE FUNCTION enforce_truck_stop_capacity_update();

-- 20. Check booking eligibility
-- Active bookings require an active driver, truck, truck stop and space.

CREATE OR REPLACE FUNCTION validate_booking_eligibility()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    driver_is_active BOOLEAN;
    truck_is_active BOOLEAN;
    stop_is_active BOOLEAN;
    stop_is_approved BOOLEAN;
    space_is_active BOOLEAN;
BEGIN
    IF NEW.booking_status IN ('pending', 'confirmed', 'checked_in') THEN
        SELECT u.is_active, t.is_active
        INTO driver_is_active, truck_is_active
        FROM drivers d
        JOIN users u ON u.user_id = d.user_id
        JOIN trucks t ON t.driver_id = d.driver_id
        WHERE d.driver_id = NEW.driver_id
          AND t.truck_id = NEW.truck_id;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'The selected driver or truck does not exist';
        END IF;

        IF NOT driver_is_active THEN
            RAISE EXCEPTION 'Inactive drivers cannot make bookings';
        END IF;

        IF NOT truck_is_active THEN
            RAISE EXCEPTION 'Inactive trucks cannot be used for bookings';
        END IF;

        SELECT is_active, (approval_status = 'approved')
        INTO stop_is_active, stop_is_approved
        FROM truck_stops
        WHERE truck_stop_id = NEW.truck_stop_id;

        IF NOT FOUND OR NOT stop_is_active OR NOT stop_is_approved THEN
            RAISE EXCEPTION 'The selected truck stop is not available for bookings';
        END IF;

        SELECT is_active
        INTO space_is_active
        FROM parking_spaces
        WHERE parking_space_id = NEW.parking_space_id
          AND truck_stop_id = NEW.truck_stop_id;

        IF NOT FOUND OR NOT space_is_active THEN
            RAISE EXCEPTION 'The selected parking space is not active';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_booking_eligibility
BEFORE INSERT OR UPDATE OF
    driver_id,
    truck_id,
    truck_stop_id,
    parking_space_id,
    booking_status
ON bookings
FOR EACH ROW EXECUTE FUNCTION validate_booking_eligibility();

-- 21. Check the database after setup

COMMIT;

SELECT current_database() AS database_name, current_user AS database_user;

SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
ORDER BY table_name;

SELECT role_id, role_name, description
FROM roles
ORDER BY role_id;

SELECT
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS referenced_table,
    ccu.column_name AS referenced_column
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
   AND tc.constraint_schema = kcu.constraint_schema
JOIN information_schema.constraint_column_usage ccu
    ON ccu.constraint_name = tc.constraint_name
   AND ccu.constraint_schema = tc.constraint_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.constraint_schema = 'public'
ORDER BY tc.table_name, kcu.ordinal_position;

SELECT
    u.user_id,
    u.first_name,
    u.last_name,
    u.email,
    r.role_name
FROM users u
JOIN user_roles ur ON ur.user_id = u.user_id
JOIN roles r ON r.role_id = ur.role_id
WHERE r.role_name = 'system_admin';

SELECT
    truck_stop_id,
    name,
    city,
    approval_status,
    total_parking_capacity
FROM truck_stops
ORDER BY truck_stop_id;

SELECT
    truck_stop_id,
    name,
    city,
    approval_status,
    total_parking_capacity
FROM truck_stops;

SELECT
    u.user_id,
    u.first_name,
    u.last_name,
    u.email,
    r.role_name
FROM users u
JOIN user_roles ur ON ur.user_id = u.user_id
JOIN roles r ON r.role_id = ur.role_id
WHERE r.role_name = 'driver';

SELECT
    t.truck_id,
    t.registration_number,
    t.driver_id,
    d.user_id,
    t.is_active
FROM trucks t
JOIN drivers d ON d.driver_id = t.driver_id
ORDER BY t.truck_id;

SELECT
    driver_id,
    user_id,
    licence_number
FROM drivers
ORDER BY driver_id;
