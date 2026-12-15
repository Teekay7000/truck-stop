from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.auth.dependencies import require_admin
from app.database import get_db
from app.schemas.platform import FacilityCreate, FacilityUpdate
from app.services.facility_service import (
    list_facilities_admin, create_facility, update_facility, delete_facility
)

router = APIRouter(prefix="/admin/facilities", tags=["Admin - Facilities"])


@router.get("")
def get_facilities(admin=Depends(require_admin), db: Session = Depends(get_db)):
    return list_facilities_admin(db)


@router.post("", status_code=status.HTTP_201_CREATED)
def add_facility(data: FacilityCreate, admin=Depends(require_admin), db: Session = Depends(get_db)):
    return create_facility(db, data, admin["user_id"])


@router.patch("/{facility_id}")
def edit_facility(facility_id: int, data: FacilityUpdate, admin=Depends(require_admin), db: Session = Depends(get_db)):
    return update_facility(db, facility_id, data, admin["user_id"])


@router.delete("/{facility_id}")
def remove_facility(facility_id: int, admin=Depends(require_admin), db: Session = Depends(get_db)):
    return delete_facility(db, facility_id, admin["user_id"])
