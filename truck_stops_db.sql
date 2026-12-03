CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 1. Roles
CREATE TABLE roles (
    role_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    role_name VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_role_name CHECK (
        role_name IN ('system_admin', 'driver', 'truck_stop_operator')
    )
);

INSERT INTO roles (role_name, description) VALUES
    ('system_admin', 'Full platform administration'),
    ('driver', 'Registers trucks, discovers truck stops and makes bookings'),
    ('truck_stop_operator', 'Manages truck-stop facilities and bookings');

-- 2. Users
CREATE TABLE users (
    user_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone_number VARCHAR(20),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. User roles
CREATE TABLE user_roles (
    user_role_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES roles(role_id) ON DELETE RESTRICT,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_user_single_role UNIQUE (user_id),
    CONSTRAINT uq_user_role UNIQUE (user_id, role_id)
);

-- 4. Drivers
CREATE TABLE drivers (
    driver_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
    licence_number VARCHAR(50) NOT NULL UNIQUE,
    licence_code VARCHAR(10) NOT NULL,
    professional_driving_permit BOOLEAN NOT NULL DEFAULT FALSE,
    pdp_expiry_date DATE,
    location_sharing_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_pdp_expiry CHECK (
        professional_driving_permit = TRUE OR pdp_expiry_date IS NULL
    )
);

-- 5. Trucks
CREATE TABLE trucks (
    truck_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    driver_id BIGINT NOT NULL REFERENCES drivers(driver_id) ON DELETE CASCADE,
    registration_number VARCHAR(20) NOT NULL UNIQUE,
    make VARCHAR(100),
    model VARCHAR(100),
    year SMALLINT,
    truck_type VARCHAR(50) NOT NULL,
    maximum_weight NUMERIC(10,2),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_truck_driver UNIQUE (truck_id, driver_id),
    CONSTRAINT chk_truck_year CHECK (year IS NULL OR year BETWEEN 1900 AND 2100),
    CONSTRAINT chk_truck_weight CHECK (maximum_weight IS NULL OR maximum_weight > 0),
    CONSTRAINT chk_truck_type CHECK (truck_type IN (
        'heavy_truck', 'articulated_truck', 'rigid_truck', 'superlink',
        'tanker', 'refrigerated_truck', 'flatbed'
    ))
);

-- 6. Truck stops
CREATE TABLE truck_stops (
    truck_stop_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    street_address VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    province VARCHAR(100) NOT NULL,
    postal_code VARCHAR(10),
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    contact_number VARCHAR(20),
    approval_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_truck_stop_status CHECK (
        approval_status IN ('pending', 'approved', 'rejected')
    ),
    CONSTRAINT chk_truck_stop_province CHECK (province IN (
        'Gauteng', 'North West', 'Free State', 'Northern Cape',
        'KwaZulu-Natal', 'Eastern Cape', 'Western Cape', 'Limpopo', 'Mpumalanga'
    ))
);

CREATE INDEX idx_truck_stops_location ON truck_stops USING GIST (location);
CREATE INDEX idx_truck_stops_approval ON truck_stops (approval_status, is_active);

-- 7. Truck stop operators
CREATE TABLE truck_stop_operators (
    operator_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    truck_stop_id BIGINT NOT NULL REFERENCES truck_stops(truck_stop_id) ON DELETE CASCADE,
    operator_role VARCHAR(30) NOT NULL DEFAULT 'manager',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_operator_stop UNIQUE (user_id, truck_stop_id)
);

CREATE INDEX idx_operators_user ON truck_stop_operators(user_id);
CREATE INDEX idx_operators_stop ON truck_stop_operators(truck_stop_id);

-- 8. Parking spaces
CREATE TABLE parking_spaces (
    parking_space_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    truck_stop_id BIGINT NOT NULL REFERENCES truck_stops(truck_stop_id) ON DELETE CASCADE,
    space_number VARCHAR(30) NOT NULL,
    space_type VARCHAR(50) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_truck_stop_space UNIQUE (truck_stop_id, space_number),
    CONSTRAINT uq_parking_space_stop UNIQUE (parking_space_id, truck_stop_id)
);

-- 9. Facilities
CREATE TABLE facilities (
    facility_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    truck_stop_id BIGINT NOT NULL REFERENCES truck_stops(truck_stop_id) ON DELETE CASCADE,
    facility_type VARCHAR(50) NOT NULL,
    facility_name VARCHAR(100) NOT NULL,
    description TEXT,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_facility_type CHECK (facility_type IN (
        'controlled_access_parking', 'security_personnel', 'surveillance',
        'lighting', 'perimeter_protection', 'accommodation', 'sleeping_facilities',
        'restaurant', 'food_services', 'bathrooms', 'showers', 'driver_rest_area', 'other'
    ))
);

CREATE INDEX idx_facilities_truck_stop ON facilities(truck_stop_id);

-- 10. Bookings
CREATE TABLE bookings (
    booking_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    driver_id BIGINT NOT NULL REFERENCES drivers(driver_id) ON DELETE RESTRICT,
    truck_id BIGINT NOT NULL,
    truck_stop_id BIGINT NOT NULL,
    parking_space_id BIGINT NOT NULL,
    arrival_time TIMESTAMPTZ NOT NULL,
    departure_time TIMESTAMPTZ NOT NULL,
    booking_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    total_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_booking_driver_truck FOREIGN KEY (truck_id, driver_id)
        REFERENCES trucks(truck_id, driver_id),
    CONSTRAINT fk_booking_parking_space FOREIGN KEY (parking_space_id, truck_stop_id)
        REFERENCES parking_spaces(parking_space_id, truck_stop_id),
    CONSTRAINT chk_booking_dates CHECK (departure_time > arrival_time),
    CONSTRAINT chk_booking_amount CHECK (total_amount >= 0),
    CONSTRAINT chk_booking_status CHECK (booking_status IN (
        'pending', 'confirmed', 'cancelled', 'completed'
    )),
    CONSTRAINT ex_booking_no_overlap EXCLUDE USING GIST (
        parking_space_id WITH =,
        tstzrange(arrival_time, departure_time, '[)') WITH &&
    ) WHERE (booking_status IN ('pending', 'confirmed'))
);

CREATE INDEX idx_bookings_driver ON bookings(driver_id);
CREATE INDEX idx_bookings_truck ON bookings(truck_id);
CREATE INDEX idx_bookings_stop ON bookings(truck_stop_id);
CREATE INDEX idx_bookings_status ON bookings(booking_status);
CREATE INDEX idx_bookings_arrival ON bookings(arrival_time);

-- 11. Payments
CREATE TABLE payments (
    payment_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id BIGINT NOT NULL REFERENCES bookings(booking_id) ON DELETE RESTRICT,
    amount NUMERIC(10,2) NOT NULL,
    payment_reference VARCHAR(100) UNIQUE,
    payment_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    payment_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_payment_amount CHECK (amount > 0),
    CONSTRAINT chk_payment_status CHECK (payment_status IN (
        'pending', 'successful', 'failed', 'refunded'
    ))
);

CREATE INDEX idx_payments_booking ON payments(booking_id);

-- 12. Driver current locations
CREATE TABLE driver_current_locations (
    driver_id BIGINT PRIMARY KEY REFERENCES drivers(driver_id) ON DELETE CASCADE,
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    accuracy_metres NUMERIC(8,2),
    speed_kmh NUMERIC(8,2),
    heading NUMERIC(6,2),
    recorded_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_location_accuracy CHECK (accuracy_metres IS NULL OR accuracy_metres >= 0),
    CONSTRAINT chk_location_speed CHECK (speed_kmh IS NULL OR speed_kmh >= 0),
    CONSTRAINT chk_location_heading CHECK (heading IS NULL OR heading BETWEEN 0 AND 360)
);

CREATE INDEX idx_driver_current_location ON driver_current_locations USING GIST (location);

-- 13. Province search anchors
CREATE TABLE province_search_anchors (
    anchor_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    province VARCHAR(100) NOT NULL UNIQUE,
    anchor_name VARCHAR(100) NOT NULL,
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    purpose TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO province_search_anchors (province, anchor_name, location, purpose) VALUES
    ('Gauteng', 'Johannesburg', ST_SetSRID(ST_MakePoint(28.0473, -26.2041), 4326)::geography, 'Initial freight-corridor research anchor'),
    ('North West', 'Rustenburg', ST_SetSRID(ST_MakePoint(27.2421, -25.6672), 4326)::geography, 'Initial freight-corridor research anchor'),
    ('Free State', 'Bloemfontein', ST_SetSRID(ST_MakePoint(26.1596, -29.0852), 4326)::geography, 'Initial freight-corridor research anchor'),
    ('Northern Cape', 'Kimberley', ST_SetSRID(ST_MakePoint(24.7499, -28.7282), 4326)::geography, 'Initial freight-corridor research anchor'),
    ('KwaZulu-Natal', 'Durban', ST_SetSRID(ST_MakePoint(31.0218, -29.8587), 4326)::geography, 'Initial freight-corridor research anchor'),
    ('Eastern Cape', 'Gqeberha', ST_SetSRID(ST_MakePoint(25.6022, -33.9608), 4326)::geography, 'Initial freight-corridor research anchor'),
    ('Western Cape', 'Cape Town', ST_SetSRID(ST_MakePoint(18.4241, -33.9249), 4326)::geography, 'Initial freight-corridor research anchor'),
    ('Limpopo', 'Polokwane', ST_SetSRID(ST_MakePoint(29.4689, -23.9045), 4326)::geography, 'Initial freight-corridor research anchor'),
    ('Mpumalanga', 'Mbombela', ST_SetSRID(ST_MakePoint(30.9853, -25.4658), 4326)::geography, 'Initial freight-corridor research anchor');

-- 14. Notifications
CREATE TABLE notifications (
    notification_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    notification_type VARCHAR(50),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_notifications_user ON notifications(user_id, is_read, created_at DESC);

-- 15. Audit logs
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

CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);
