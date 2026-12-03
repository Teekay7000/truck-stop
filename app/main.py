from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.routers import (
    admin_router, auth_router, booking_router, driver_router,
    location_router, notification_router, payment_router,
    truck_router, truck_stop_router, user_router,
)

app = FastAPI(
    title="South African Truck Stop Network API",
    description="A platform connecting drivers with participating truck stops.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for router_module in (
    auth_router, user_router, driver_router, truck_router,
    truck_stop_router, booking_router, payment_router,
    notification_router, location_router, admin_router,
):
    app.include_router(router_module.router)


@app.get("/", tags=["System"])
def home():
    return {"message": "Truck Stop Network API is running."}


@app.get("/health", tags=["System"])
def health_check():
    return {"status": "healthy"}


@app.get("/health/database", tags=["System"])
def database_health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "database connection successful"}
