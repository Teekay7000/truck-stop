from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth.dependencies import require_admin
from app.database import get_db
from app.schemas.platform import TruckStopUpdate
from app.services.admin_service import admin_list_truck_stops, admin_update_truck_stop, admin_delete_truck_stop

router = APIRouter(prefix="/admin/truck-stops", tags=["Admin - Truck Stops"])


@router.get("")
def get_all_truck_stops(admin=Depends(require_admin), db: Session = Depends(get_db)):
    return admin_list_truck_stops(db)


@router.patch("/{truck_stop_id}")
def update_truck_stop(truck_stop_id: int, data: TruckStopUpdate, admin=Depends(require_admin), db: Session = Depends(get_db)):
    return admin_update_truck_stop(db, truck_stop_id, data, admin["user_id"])


@router.delete("/{truck_stop_id}")
def deactivate_truck_stop(truck_stop_id: int, admin=Depends(require_admin), db: Session = Depends(get_db)):
    return admin_delete_truck_stop(db, truck_stop_id, admin["user_id"])
