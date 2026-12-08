
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.auth.dependencies import require_admin
from app.database import get_db
from app.schemas.parking import ParkingSpaceCreate, ParkingSpaceUpdate
from app.services.parking_service import (
    get_admin_parking_spaces,
    create_parking_space,
    update_parking_space
)


router = APIRouter(
    prefix="/admin/parking-spaces",
    tags=["Admin - Parking Spaces"]
)


@router.get("")
def read_parking_spaces(
    current_user: dict = Depends(require_admin),
    db: Session = Depends(get_db)
):
    return get_admin_parking_spaces(db)


@router.post("", status_code=status.HTTP_201_CREATED)
def add_parking_space(
    data: ParkingSpaceCreate,
    current_user: dict = Depends(require_admin),
    db: Session = Depends(get_db)
):
    return create_parking_space(db, data)


@router.patch("/{parking_space_id}")
def edit_parking_space(
    parking_space_id: int,
    data: ParkingSpaceUpdate,
    current_user: dict = Depends(require_admin),
    db: Session = Depends(get_db)
):
    return update_parking_space(db, parking_space_id, data)
