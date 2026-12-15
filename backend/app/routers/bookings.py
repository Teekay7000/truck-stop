
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.auth.dependencies import require_driver
from app.database import get_db
from app.schemas.booking import BookingCreate
from app.services.booking_service import (
    cancel_booking,
    check_in_booking,
    check_out_booking,
    create_booking,
    get_driver_booking,
    get_driver_bookings
)


router = APIRouter(
    prefix="/bookings",
    tags=["Bookings"]
)


@router.post("/", status_code=status.HTTP_201_CREATED)
def add_booking(
    data: BookingCreate,
    current_user: dict = Depends(require_driver),
    db: Session = Depends(get_db)
):
    return create_booking(
        db,
        current_user["user_id"],
        data
    )


@router.get("/")
def list_bookings(
    current_user: dict = Depends(require_driver),
    db: Session = Depends(get_db)
):
    return get_driver_bookings(
        db,
        current_user["user_id"]
    )


@router.get("/{booking_id}")
def booking_details(
    booking_id: int,
    current_user: dict = Depends(require_driver),
    db: Session = Depends(get_db)
):
    return get_driver_booking(
        db,
        current_user["user_id"],
        booking_id
    )


@router.post("/{booking_id}/cancel")
def cancel_driver_booking(
    booking_id: int,
    current_user: dict = Depends(require_driver),
    db: Session = Depends(get_db)
):
    return cancel_booking(
        db,
        current_user["user_id"],
        booking_id
    )


@router.post("/{booking_id}/check-in")
def check_in_driver_booking(
    booking_id: int,
    current_user: dict = Depends(require_driver),
    db: Session = Depends(get_db)
):
    return check_in_booking(
        db,
        current_user["user_id"],
        booking_id
    )


@router.post("/{booking_id}/check-out")
def check_out_driver_booking(
    booking_id: int,
    current_user: dict = Depends(require_driver),
    db: Session = Depends(get_db)
):
    return check_out_booking(
        db,
        current_user["user_id"],
        booking_id
    )
