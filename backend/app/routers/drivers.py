
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.schemas.location import DriverLocationUpdate, DriverLocationResponse
from app.services.location_service import update_driver_location

from app.auth.dependencies import require_driver
from app.database import get_db
from app.schemas.driver import (
    DriverProfileCreate,
    DriverProfileUpdate,
    DriverProfileResponse
)
from app.services.driver_service import (
    get_driver_profile,
    create_driver_profile,
    update_driver_profile
)


router = APIRouter(
    prefix="/drivers",
    tags=["Drivers"]
)


@router.get("/me", response_model=DriverProfileResponse)
def read_driver_profile(
    current_user: dict = Depends(require_driver),
    db: Session = Depends(get_db)
):
    profile = get_driver_profile(db, current_user["user_id"])

    if not profile:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Driver profile not found.")

    return profile


@router.post(
    "/me",
    response_model=DriverProfileResponse,
    status_code=status.HTTP_201_CREATED
)
def create_profile(
    data: DriverProfileCreate,
    current_user: dict = Depends(require_driver),
    db: Session = Depends(get_db)
):
    return create_driver_profile(db, current_user["user_id"], data)


@router.put("/me", response_model=DriverProfileResponse)
def update_profile(
    data: DriverProfileUpdate,
    current_user: dict = Depends(require_driver),
    db: Session = Depends(get_db)
):
    return update_driver_profile(db, current_user["user_id"], data)

@router.put("/me/location", response_model=DriverLocationResponse)
def save_driver_location(
    data: DriverLocationUpdate,
    current_user: dict = Depends(require_driver),
    db: Session = Depends(get_db)
):
    return update_driver_location(
        db,
        current_user["user_id"],
        data.latitude,
        data.longitude
    )
