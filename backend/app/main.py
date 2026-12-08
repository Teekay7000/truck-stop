
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import SQLAlchemyError

from app.config import settings
from app.database import check_database_connection
from app.routers.auth import router as auth_router
from app.routers.drivers import router as drivers_router
from app.routers.trucks import router as trucks_router
from app.routers.truck_stops import router as truck_stops_router
from app.routers.admin_parking import router as admin_parking_router
from app.routers.parking import router as parking_router
from app.routers.bookings import router as bookings_router


app = FastAPI(
    title=settings.APP_NAME,
    description="Backend API for the South African Truck Stop Network",
    version="1.0.0",
    debug=settings.DEBUG
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.FRONTEND_URL,
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


app.include_router(auth_router)
app.include_router(drivers_router)
app.include_router(trucks_router)
app.include_router(truck_stops_router)
app.include_router(admin_parking_router)
app.include_router(parking_router)
app.include_router(bookings_router)


@app.get("/")
def root():
    return {
        "message": "Truck Stop Network API is running",
        "environment": settings.APP_ENV
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "application": settings.APP_NAME
    }


@app.get("/health/database")
def database_health():
    try:
        check_database_connection()

        return {
            "status": "connected",
            "database": "truck_stops_db"
        }

    except SQLAlchemyError:
        raise HTTPException(
            status_code=503,
            detail="Database connection failed"
        )
