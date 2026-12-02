# South African Truck Stop Network

## Project Overview

The South African Truck Stop Network is a platform designed to connect trucking companies, truck drivers and truck-stop operators across South Africa.

The goal is to provide a central platform where users can discover truck stops, view available facilities and, as development progresses, reserve secure parking for their trucks.

The project focuses on improving access to reliable truck-stop facilities and making truck parking easier to manage.

## Technology Stack

- **Python** – Backend development
- **FastAPI** – REST API framework
- **PostgreSQL** – Relational database
- **SQLAlchemy** – Object-relational mapping (ORM)
- **Pydantic** – Data validation and schemas
- **Git and GitHub** – Version control

## Project Structure

The current repository contains the following backend files:

```text
truck-stop-network/
│
├── app/
│   ├── models.py
│   ├── schemas.py
│   ├── database.py
│   └── main.py
│
├── sql/
│   └── database.sql
│
└── README.md
```

- `models.py` – Defines the SQLAlchemy models representing the database tables.
- `schemas.py` – Defines Pydantic schemas for request validation and response data.
- `database.py` – Configures the PostgreSQL database connection and SQLAlchemy session.
- `main.py` – Contains the FastAPI application entry point.
- `database.sql` – Contains the PostgreSQL database structure, constraints and indexes.

## Database Design

PostgreSQL is used as the primary database.

The database currently consists of 17 tables:

| Table | Purpose |
|---|---|
| `roles` | Stores system user roles |
| `users` | Stores user account information |
| `user_roles` | Links users to their assigned roles |
| `companies` | Stores trucking company information |
| `company_users` | Manages company memberships |
| `drivers` | Stores driver and licence information |
| `trucks` | Stores company truck information |
| `truck_stops` | Stores truck-stop details |
| `truck_stop_operators` | Links operators to truck stops |
| `parking_spaces` | Stores individual parking spaces |
| `facilities` | Stores available truck-stop facilities |
| `bookings` | Manages parking reservations |
| `subscription_plans` | Stores available subscription plans |
| `subscriptions` | Manages company subscriptions |
| `payments` | Records payment information |
| `notifications` | Stores user notifications |
| `audit_logs` | Records important system activities |

### Database Features

The database design includes:

- Primary and foreign key relationships.
- Unique constraints to prevent duplicate records.
- Check constraints for data validation.
- Indexes to support database queries.
- Role-based user relationships.
- Booking time-overlap prevention using PostgreSQL exclusion constraints.
- PostgreSQL `INET` support for storing IP addresses.

The database follows a database-first approach, with the SQL schema maintained separately from the SQLAlchemy models.

## Current Development Progress

### Backend Foundation

- [x] FastAPI application setup
- [x] PostgreSQL database configuration
- [x] SQLAlchemy model definitions
- [x] Pydantic schema definitions
- [x] Database schema design
- [x] User and role management structure
- [x] Company and driver data structures
- [x] Truck and truck-stop data structures
- [x] Parking and booking data structures
- [x] Subscription and payment data structures
- [x] Database constraints and indexes

Development is ongoing, with further API functionality and frontend integration forming part of the next stages.

## Running the Application

Activate the project's Python virtual environment, then start the FastAPI application:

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

The project has progressed beyond the initial database and CRUD stage. Its current focus is building the backend foundation around a structured PostgreSQL database, with separate SQLAlchemy models and Pydantic schemas.

The longer-term objective is to develop a platform that supports truck-stop discovery, company management, secure parking reservations and subscription-based services across South Africa.
