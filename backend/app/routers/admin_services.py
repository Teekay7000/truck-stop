from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.auth.dependencies import require_admin
from app.database import get_db
from app.schemas.platform import ServiceCreate, ServiceUpdate
from app.services.service_catalog_service import (
    list_services_admin, create_service, update_service, delete_service
)

router = APIRouter(prefix="/admin/services", tags=["Admin - Services"])


@router.get("")
def get_services(admin=Depends(require_admin), db: Session = Depends(get_db)):
    return list_services_admin(db)


@router.post("", status_code=status.HTTP_201_CREATED)
def add_service(data: ServiceCreate, admin=Depends(require_admin), db: Session = Depends(get_db)):
    return create_service(db, data, admin["user_id"])


@router.patch("/{service_id}")
def edit_service(service_id: int, data: ServiceUpdate, admin=Depends(require_admin), db: Session = Depends(get_db)):
    return update_service(db, service_id, data, admin["user_id"])


@router.delete("/{service_id}")
def remove_service(service_id: int, admin=Depends(require_admin), db: Session = Depends(get_db)):
    return delete_service(db, service_id, admin["user_id"])
