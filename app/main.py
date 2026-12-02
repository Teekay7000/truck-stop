
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.database import engine

from app.routers import (
    auth_router,
    user_router,
    company_router,
    truck_router,
    driver_router,
    truck_stop_router,
    booking_router,
    subscription_router,
    payment_router,
    admin_router,
    notification_router
)


app = FastAPI(
    title="Truck Stop Network API",
    description=(
        "A platform connecting trucking companies, "
        "drivers and secure truck stops across South Africa."
    ),
    version="1.0.0"
)


# CORS CONFIGURATION
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# REGISTER APPLICATION ROUTERS
app.include_router(auth_router.router)
app.include_router(user_router.router)
app.include_router(company_router.router)
app.include_router(truck_router.router)
app.include_router(driver_router.router)
app.include_router(truck_stop_router.router)
app.include_router(booking_router.router)
app.include_router(subscription_router.router)
app.include_router(payment_router.router)
app.include_router(admin_router.router)
app.include_router(notification_router.router)


# ROOT ENDPOINT
@app.get("/")
def root():
    return {
        "message": "Truck Stop Network API is running",
        "version": "1.0.0",
        "status": "online"
    }


# DATABASE HEALTH CHECK
@app.get("/health/database")
def database_health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "database": "connected",
            "status": "healthy"
        }

    except Exception:
        return {
            "database": "disconnected",
            "status": "unhealthy"
        }
