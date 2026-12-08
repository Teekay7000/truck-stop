
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from fastapi import status
from app.auth.dependencies import require_admin
from app.schemas.truck_stop import TruckStopCreate
from app.services.truck_stop_service import create_truck_stop

from app.database import get_db
from app.services.truck_stop_service import (
    get_truck_stops,
    get_nearby_truck_stops,
    search_truck_stops,
    get_truck_stop
)


router = APIRouter(
    prefix="/truck-stops",
    tags=["Truck Stops"]
)


@router.get("/")
def read_truck_stops(
    db: Session = Depends(get_db)
):
    return get_truck_stops(db)


@router.get("/nearby")
def read_nearby_truck_stops(
    latitude: float = Query(ge=-90, le=90),
    longitude: float = Query(ge=-180, le=180),
    radius_km: float = Query(default=100, gt=0, le=1000),
    db: Session = Depends(get_db)
):
    return get_nearby_truck_stops(
        db,
        latitude,
        longitude,
        radius_km
    )


@router.get("/search")
def read_searched_truck_stops(
    q: str = Query(min_length=2, max_length=100),
    db: Session = Depends(get_db)
):
    return search_truck_stops(db, q)


@router.get("/{truck_stop_id}")
def read_truck_stop(
    truck_stop_id: int,
    db: Session = Depends(get_db)
):
    return get_truck_stop(db, truck_stop_id)

@router.post("/", status_code=status.HTTP_201_CREATED)
def add_truck_stop(
    data: TruckStopCreate,
    current_user: dict = Depends(require_admin),
    db: Session = Depends(get_db)
):
    return create_truck_stop(db, data)
