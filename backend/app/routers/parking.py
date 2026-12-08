
from datetime import datetime

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.auth.dependencies import require_driver
from app.database import get_db
from app.services.parking_service import get_available_parking_spaces


router = APIRouter(
    prefix="/truck-stops",
    tags=["Parking Availability"]
)


@router.get("/{truck_stop_id}/available-spaces")
def read_available_spaces(
    truck_stop_id: int,
    arrival_time: datetime = Query(),
    departure_time: datetime = Query(),
    current_user: dict = Depends(require_driver),
    db: Session = Depends(get_db)
):
    return get_available_parking_spaces(
        db,
        truck_stop_id,
        arrival_time,
        departure_time
    )
