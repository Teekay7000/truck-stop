from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.auth.dependencies import require_driver, require_admin
from app.database import get_db
from app.schemas.platform import ServiceOrderCreate, ServiceOrderStatusUpdate
from app.services.service_order_service import (
    create_service_order, get_driver_service_orders, get_driver_service_order,
    list_service_orders_admin, update_service_order_status
)

driver_router = APIRouter(prefix="/service-orders", tags=["Service Orders"])
admin_router = APIRouter(prefix="/admin/service-orders", tags=["Admin - Service Orders"])


@driver_router.post("", status_code=status.HTTP_201_CREATED)
def create_order(data: ServiceOrderCreate, driver=Depends(require_driver), db: Session = Depends(get_db)):
    return create_service_order(db, driver["user_id"], data)


@driver_router.get("")
def get_orders(driver=Depends(require_driver), db: Session = Depends(get_db)):
    return get_driver_service_orders(db, driver["user_id"])


@driver_router.get("/{order_id}")
def get_order(order_id: int, driver=Depends(require_driver), db: Session = Depends(get_db)):
    return get_driver_service_order(db, driver["user_id"], order_id)


@admin_router.get("")
def get_all_orders(admin=Depends(require_admin), db: Session = Depends(get_db)):
    return list_service_orders_admin(db)


@admin_router.patch("/{order_id}/status")
def change_order_status(order_id: int, data: ServiceOrderStatusUpdate, admin=Depends(require_admin), db: Session = Depends(get_db)):
    return update_service_order_status(db, order_id, data.order_status, admin["user_id"])
