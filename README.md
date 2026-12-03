# South African Truck Stop Network

## Project Overview

The South African Truck Stop Network is a driver-first platform designed to connect truck drivers with participating truck-stop operators across South Africa.

The platform enables drivers to register their trucks, discover nearby truck stops, view available facilities, reserve parking spaces and manage their bookings.

Truck-stop operators can manage their facilities, parking spaces and incoming bookings, while system administrators oversee platform operations and approve truck stops.

The project aims to improve access to secure truck parking and reliable facilities for drivers travelling across South Africa.

## Technology Stack

- **Python** – Backend development
- **FastAPI** – REST API framework
- **PostgreSQL** – Relational database
- **PostGIS** – Geographic data storage and location-based searches
- **SQLAlchemy** – Object-relational mapping (ORM)
- **Pydantic** – Data validation and schemas
- **JWT** – Authentication and token-based access
- **bcrypt** – Password hashing
- **Git and GitHub** – Version control

## Project Structure

The backend is organised into separate modules for authentication, access control, API routes and business logic.

```text
truck-stop-network/
│
├── app/
│   ├── routers/
│   │   ├── auth_router.py
│   │   ├── admin_router.py
│   │   ├── driver_router.py
│   │   ├── truck_router.py
│   │   ├── truck_stop_router.py
│   │   ├── booking_router.py
│   │   ├── payment_router.py
│   │   ├── notification_router.py
│   │   └── user_router.py
│   │
│   ├── services/
│   │   ├── admin_service.py
│   │   ├── booking_service.py
│   │   ├── driver_service.py
│   │   ├── facility_service.py
│   │   ├── location_service.py
│   │   ├── notification_service.py
│   │   ├── parking_service.py
│   │   ├── payment_service.py
│   │   ├── truck_service.py
│   │   ├── truck_stop_service.py
│   │   └── user_service.py
│   │
│   ├── access_control.py
│   ├── auth.py
│   ├── database.py
│   ├── main.py
│   ├── models.py
│   ├── permissions.py
│   ├── role_service.py
│   └── schemas.py
│
├── sql/
│   └── database.sql
│
├── .env
├── .gitignore
├── requirements.txt
└── README.md
```

### Core Backend Files

- `main.py` – Initialises the FastAPI application and registers API routers.
- `database.py` – Configures the PostgreSQL connection and SQLAlchemy sessions.
- `models.py` – Defines SQLAlchemy models corresponding to the database tables.
- `schemas.py` – Defines Pydantic schemas for request validation and response data.
- `auth.py` – Handles password hashing, JWT generation and user authentication.
- `access_control.py` – Provides reusable role-based access dependencies.
- `permissions.py` – Defines permissions assigned to platform roles.
- `role_service.py` – Handles user role retrieval and assignment.

### Routers

Routers define the API endpoints and handle incoming HTTP requests.

### Services

Services contain the application logic, including driver management, truck registration, truck-stop operations, bookings, parking, payments and location services.

## Database Design

PostgreSQL is the primary database, with PostGIS providing geographic data support for location-based functionality.

The database currently consists of **15 tables**:

| Table | Purpose |
|---|---|
| `roles` | Stores platform roles |
| `users` | Stores user account information |
| `user_roles` | Assigns one platform role to each user |
| `drivers` | Stores driver and licence information |
| `trucks` | Stores driver-owned truck information |
| `truck_stops` | Stores truck-stop details and geographic locations |
| `truck_stop_operators` | Links operators to truck stops |
| `parking_spaces` | Stores individual parking spaces |
| `facilities` | Stores available truck-stop facilities |
| `bookings` | Manages parking reservations |
| `payments` | Records booking payment information |
| `driver_current_locations` | Stores the latest location shared by a driver |
| `province_search_anchors` | Stores geographic research reference points |
| `notifications` | Stores user notifications |
| `audit_logs` | Records important system activities |

### Platform Roles

The platform uses three roles:

- **Driver** – Registers trucks, discovers truck stops, makes bookings and manages personal account information.
- **Truck Stop Operator** – Manages participating truck stops, parking spaces, facilities and bookings.
- **System Administrator** – Oversees the platform and manages truck-stop approval.

Each user account is assigned one platform role.

### Database Features

The database design includes:

- Primary and foreign key relationships.
- Unique constraints to prevent duplicate records.
- Check constraints for data validation.
- Indexes to support database queries.
- Role assignment with one role per user.
- Driver-owned truck relationships.
- Booking time-overlap prevention using PostgreSQL exclusion constraints.
- PostGIS `GEOGRAPHY(POINT, 4326)` for geographic locations.
- GIST indexes for spatial queries.
- PostgreSQL `INET` support for IP addresses.

The database follows a **database-first approach**. The SQL schema is maintained separately from the SQLAlchemy models.

The province search anchors represent initial geographic research points. They are not verified truck-stop locations or confirmed available land.

## Authentication and Access Control

The backend uses JWT-based authentication and role-based access control.

Authentication and access-control components include:

- Password hashing with bcrypt.
- JWT access-token generation and verification.
- Retrieval of the authenticated user.
- Role-based endpoint protection.
- Permission definitions for platform roles.
- Role assignment and retrieval.

Public account registration is intended for drivers. System administrator accounts are provisioned separately rather than through public registration.

## Current Development Progress

### Database and Backend Foundation

- [x] PostgreSQL database design
- [x] PostGIS geographic support
- [x] SQLAlchemy model definitions
- [x] Pydantic schema definitions
- [x] Database connection configuration
- [x] FastAPI application setup
- [x] Initial API router structure
- [x] Service-layer structure

### Authentication and Access Control

- [x] Password hashing implementation
- [x] JWT authentication implementation
- [x] Access-control module
- [x] Role-based permission definitions
- [x] Role service implementation

### Application Development

- [ ] Complete endpoint integration
- [ ] Driver registration and profile management
- [ ] Truck registration and management
- [ ] Truck-stop discovery
- [ ] Truck-stop operator management
- [ ] Parking space and facility management
- [ ] Booking management
- [ ] Payment gateway integration
- [ ] Driver location sharing
- [ ] Notification functionality
- [ ] Frontend integration
- [ ] End-to-end application testing

## Environment Configuration

The application uses environment variables to store database credentials and authentication settings.

Create a `.env` file in the project root:

```env
DATABASE_URL=postgresql+psycopg2://postgres:YOUR_PASSWORD@localhost:5432/truck_stops_db

SECRET_KEY=YOUR_SECRET_KEY

ACCESS_TOKEN_EXPIRE_MINUTES=60
```

Replace the placeholder values with your local PostgreSQL password and generated secret key.

The `.env` file should not be committed to GitHub.

## Running the Application

Activate the project's Python virtual environment and install the dependencies:

```bash
pip install -r requirements.txt
```

Start the FastAPI application:

```bash
uvicorn app.main:app --reload
```

The API will be available at:

```text
http://127.0.0.1:8000
```

### API Documentation

FastAPI provides interactive API documentation at:

```text
http://127.0.0.1:8000/docs
```

## Project Status

The project has progressed beyond the initial database design stage. The PostgreSQL/PostGIS database, backend foundation, authentication and access-control components have been established.

Current development focuses on connecting the API routers and service layer, implementing the platform's core functionality and integrating the frontend.

The long-term objective is to develop a South African truck-stop network that makes secure parking, driver facilities and truck-stop management more accessible through a centralised platform.
