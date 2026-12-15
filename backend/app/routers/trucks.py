
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.auth.dependencies import require_driver
from app.database import get_db
from app.schemas.truck import (
    TruckCreate,
    TruckUpdate,
    TruckResponse
)
from app.services.truck_service import (
    get_driver_trucks,
    create_truck,
    update_truck,
    deactivate_truck
)


router = APIRouter(
    prefix="/trucks",
    tags=["Trucks"]
)


@router.get("/", response_model=list[TruckResponse])
def read_trucks(
    current_user: dict = Depends(require_driver),
    db: Session = Depends(get_db)
):
    return get_driver_trucks(db, current_user["user_id"])


@router.post(
    "/",
    response_model=TruckResponse,
    status_code=status.HTTP_201_CREATED
)
def register_truck(
    data: TruckCreate,
    current_user: dict = Depends(require_driver),
    db: Session = Depends(get_db)
):
    return create_truck(db, current_user["user_id"], data)


@router.put("/{truck_id}", response_model=TruckResponse)
def edit_truck(
    truck_id: int,
    data: TruckUpdate,
    current_user: dict = Depends(require_driver),
    db: Session = Depends(get_db)
):
    return update_truck(
        db,
        current_user["user_id"],
        truck_id,
        data
    )


@router.delete("/{truck_id}")
def remove_truck(
    truck_id: int,
    current_user: dict = Depends(require_driver),
    db: Session = Depends(get_db)
):
    return deactivate_truck(
        db,
        current_user["user_id"],
        truck_id
    )
