from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth.dependencies import require_driver
from app.database import get_db
from app.services.facility_service import list_stop_facilities

router = APIRouter(prefix="/truck-stops", tags=["Facilities"])


@router.get("/{truck_stop_id}/facilities")
def get_truck_stop_facilities(truck_stop_id: int, driver=Depends(require_driver), db: Session = Depends(get_db)):
    return list_stop_facilities(db, truck_stop_id)
