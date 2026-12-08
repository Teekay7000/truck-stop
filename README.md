# Truck Stop Network – Backend

## Overview

The Truck Stop Network is a South African truck parking and stop management platform designed to help truck drivers find secure parking facilities, manage bookings and access services along their routes.

This repository contains the backend application, built with **FastAPI** and **PostgreSQL**. It provides REST API endpoints for authentication, driver management, truck registration, truck stop discovery, parking availability and bookings.

## Technology Stack

- **Python** – Backend programming language
- **FastAPI** – REST API framework
- **PostgreSQL** – Relational database
- **SQLAlchemy** – Database connectivity and SQL execution
- **Pydantic** – Request validation and data schemas
- **JWT** – Authentication and access tokens
- **Argon2** – Password hashing
- **Uvicorn** – ASGI application server

## Implemented Features

### 1. Authentication and Authorisation

- Driver registration and login.
- System administrator authentication.
- Password hashing using Argon2.
- JWT-based authentication.
- Protected API endpoints.
- Role-based access control for drivers and system administrators.

The platform currently supports two roles:

- `driver`
- `system_admin`

### 2. Driver Management

- Create driver profiles.
- Retrieve authenticated driver profiles.
- Update driver information.
- Store driving licence information.
- Store Professional Driving Permit (PDP) details.
- Associate drivers with registered companies.

### 3. Truck Management

- Register trucks.
- Retrieve registered trucks.
- Update truck information.
- Delete registered trucks.
- Associate trucks with their respective drivers.
- Validate truck ownership.

Truck information includes registration numbers, manufacturer, model, year, truck type and maximum weight.

### 4. GPS Location Management

- Receive driver GPS coordinates.
- Store driver locations in PostgreSQL.
- Update existing driver locations.
- Use location coordinates to calculate distances to truck stops.
- Support nearby truck stop discovery.

### 5. Truck Stop Management

- Create truck stop records.
- Store truck stop addresses and geographical coordinates.
- Manage parking capacity.
- Retrieve approved and active truck stops.
- Search for truck stops.
- Find nearby truck stops using geographical distance calculations.

### 6. Parking Space Management

- Register parking spaces.
- Retrieve parking spaces.
- Update parking space information.
- Track parking space availability.
- Validate truck stop parking capacity.
- Prevent overlapping active bookings for the same parking space.
- Check availability for requested arrival and departure periods.

### 7. Booking Management

Drivers can:

- Create parking bookings.
- View all their bookings.
- Retrieve individual booking details.
- Cancel eligible bookings.
- Check in when arriving at a truck stop.
- Check out when leaving.

The booking system validates:

- Driver ownership of the selected truck.
- Parking space ownership by the selected truck stop.
- Parking space availability.
- Booking date and time validity.
- Conflicting reservations.

The booking service also searches for alternative truck stops when the requested location has no available parking.

## Database

The application uses PostgreSQL as its primary database.

The database includes the following tables:

| Table | Purpose |
|---|---|
| roles | Platform user roles |
| users | User accounts |
| user_roles | User role assignments |
| companies | Transport companies |
| drivers | Driver profiles |
| trucks | Registered trucks |
| driver_locations | Driver GPS locations |
| truck_stops | Truck stop information |
| parking_spaces | Individual parking spaces |
| bookings | Parking reservations |
| facilities | Truck stop facilities |
| services | Available truck stop services |
| service_orders | Driver service orders |
| service_order_items | Items within service orders |
| payments | Payment records |
| notifications | User notifications |
| audit_logs | Platform activity records |

The database uses foreign keys, unique constraints, check constraints, indexes and booking-overlap protection to maintain data integrity.

## Project Structure

```text
backend/
├── app/
│   ├── auth/
│   │   ├── security.py
│   │   └── dependencies.py
│   ├── schemas/
│   │   ├── auth.py
│   │   ├── driver.py
│   │   ├── truck.py
│   │   ├── location.py
│   │   ├── parking.py
│   │   ├── booking.py
│   │   └── truck_stop.py
│   ├── routers/
│   │   ├── auth.py
│   │   ├── drivers.py
│   │   ├── trucks.py
│   │   ├── truck_stops.py
│   │   ├── admin_parking.py
│   │   ├── parking.py
│   │   └── bookings.py
│   ├── services/
│   │   ├── auth_service.py
│   │   ├── driver_service.py
│   │   ├── truck_service.py
│   │   ├── location_service.py
│   │   ├── truck_stop_service.py
│   │   ├── parking_service.py
│   │   └── booking_service.py
│   ├── main.py
│   ├── config.py
│   └── database.py
├── .env.example
├── requirements.txt
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Teekay7000/truck-stop.git
cd truck-stop/backend
```

### 2. Create a virtual environment

```bash
python -m venv venv
```

Activate it on Windows:

```powershell
venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file using `.env.example` as a reference.

Configure your PostgreSQL connection and authentication settings:

```env
DATABASE_URL=postgresql+psycopg://username:password@localhost:5432/truck_stops_db
JWT_SECRET_KEY=your_secure_secret_key
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
FRONTEND_URL=http://localhost:5173
```

Replace the example values with your own local configuration.

**Never commit your `.env` file or database credentials to GitHub.**

### 5. Set up the database

Create the PostgreSQL database and execute the project's SQL schema to create the required tables, constraints, indexes and triggers.

### 6. Run the application

From the backend directory:

```bash
uvicorn app.main:app --reload
```

The API will be available at:

```text
http://127.0.0.1:8000
```

## API Documentation

FastAPI automatically generates interactive API documentation.

- **Swagger UI:** http://127.0.0.1:8000/docs
- **ReDoc:** http://127.0.0.1:8000/redoc

These interfaces can be used to inspect endpoints, submit requests and test API functionality.

## Development Status

The following backend modules have been implemented:

- Authentication and authorisation
- Driver profile management
- Truck management
- Driver GPS location management
- Truck stop management
- Parking space management
- Booking creation and management

Additional modules planned for development include:

- Facilities management
- Services and service orders
- Payment management
- Notifications
- Administrative truck stop management
- User and company administration
- Dashboard statistics
- Audit logging
- Further integration and end-to-end testing

## Project Objective

The long-term objective is to develop a secure and reliable truck stop network across South Africa.

The platform aims to improve access to truck parking, simplify reservations, support location-based discovery and provide drivers with access to essential services during their journeys.

## Author

**Thokozani Donald Mohapi**

GitHub: [Teekay7000](https://github.com/Teekay7000)
