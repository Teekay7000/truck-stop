# Truck Stop Network Backend

FastAPI and PostgreSQL backend for the South African Truck Stop Network.

## Implemented modules

- Authentication with JWT and Argon2 password hashing.
- Driver profile management and company association.
- Truck registration and management.
- Driver GPS location storage and nearby truck stop discovery.
- Truck stop discovery and administrator management.
- Parking space management and availability checks.
- Booking creation, retrieval, cancellation, check-in and check-out.
- Facility catalogue with administrator management and driver discovery.
- Service catalogue with administrator management and driver discovery.
- Service orders with item-level pricing and administrator status management.
- Payment records linked to a booking or service order.
- Driver notifications and administrator notification creation.
- Administrator management of users, drivers, trucks and companies.
- Administrator dashboard summary and audit log retrieval.

## Technology

- Python
- FastAPI
- PostgreSQL
- SQLAlchemy
- Pydantic
- JWT
- Argon2
- Uvicorn

## Project structure

```text
backend/
├── app/
│   ├── auth/
│   ├── routers/
│   ├── schemas/
│   ├── services/
│   ├── config.py
│   ├── database.py
│   └── main.py
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

## Setup

Run these commands from the `backend` directory.

```bash
python -m venv venv
```

Activate the environment on Windows PowerShell:

```powershell
venv\\Scripts\\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a local `.env` file using `.env.example` as a template. Configure the PostgreSQL connection string and a strong JWT secret.

Create the PostgreSQL database and run the project's database schema before starting the API. The schema file is maintained separately from this backend package.

Start the API:

```bash
uvicorn app.main:app --reload
```

API base URL:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

- Swagger UI: `http://127.0.0.1:8000/docs`
- ReDoc: `http://127.0.0.1:8000/redoc`

## Main API groups

| Area | Endpoint prefix |
|---|---|
| Authentication | `/auth` |
| Driver profiles | `/drivers` |
| Trucks | `/trucks` |
| Truck stops | `/truck-stops` |
| Parking availability | `/truck-stops/{truck_stop_id}/available-spaces` |
| Bookings | `/bookings` |
| Driver facilities | `/truck-stops/{truck_stop_id}/facilities` |
| Admin facilities | `/admin/facilities` |
| Driver services | `/truck-stops/{truck_stop_id}/services` |
| Admin services | `/admin/services` |
| Service orders | `/service-orders` |
| Admin service orders | `/admin/service-orders` |
| Payments | `/payments` |
| Admin payments | `/admin/payments` |
| Notifications | `/notifications` |
| Admin notifications | `/admin/notifications` |
| Admin truck stops | `/admin/truck-stops` |
| Admin users and drivers | `/admin/users`, `/admin/drivers` |
| Admin trucks | `/admin/trucks` |
| Admin companies | `/admin/companies` |
| Admin dashboard | `/admin/dashboard/summary` |
| Audit logs | `/admin/audit-logs` |

## Roles

The application supports two roles:

- `driver`
- `system_admin`

Administrator endpoints require the `system_admin` role. Driver endpoints require the `driver` role. Drivers can only retrieve or change their own bookings, service orders, payments and notifications.

## Payment integration note

The payment module currently creates and manages payment records. It does not connect to a bank, card processor or payment gateway, and a payment must not be marked as paid until a trusted payment provider confirms it.

## Development and verification

The code package has been checked for Python syntax. Database integration, endpoint behaviour, permissions, SQL constraints and complete workflows must still be verified against the target PostgreSQL database.

Do not commit `.env`, database passwords, JWT secrets or the Python virtual environment.
