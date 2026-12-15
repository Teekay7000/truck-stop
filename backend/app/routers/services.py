from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth.dependencies import require_driver
from app.database import get_db
from app.services.service_catalog_service import list_stop_services

router = APIRouter(prefix="/truck-stops", tags=["Services"])


@router.get("/{truck_stop_id}/services")
def get_truck_stop_services(truck_stop_id: int, driver=Depends(require_driver), db: Session = Depends(get_db)):
    return list_stop_services(db, truck_stop_id)
