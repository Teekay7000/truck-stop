from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.auth.dependencies import require_driver, require_admin
from app.database import get_db
from app.schemas.platform import PaymentCreate, PaymentStatusUpdate
from app.services.payment_service import (
    create_payment_record, list_driver_payments, list_payments_admin, update_payment_status
)

driver_router = APIRouter(prefix="/payments", tags=["Payments"])
admin_router = APIRouter(prefix="/admin/payments", tags=["Admin - Payments"])


@driver_router.post("", status_code=status.HTTP_201_CREATED)
def create_payment(data: PaymentCreate, driver=Depends(require_driver), db: Session = Depends(get_db)):
    return create_payment_record(db, driver["user_id"], data)


@driver_router.get("")
def get_payments(driver=Depends(require_driver), db: Session = Depends(get_db)):
    return list_driver_payments(db, driver["user_id"])


@admin_router.get("")
def get_all_payments(admin=Depends(require_admin), db: Session = Depends(get_db)):
    return list_payments_admin(db)


@admin_router.patch("/{payment_id}/status")
def change_payment_status(payment_id: int, data: PaymentStatusUpdate, admin=Depends(require_admin), db: Session = Depends(get_db)):
    return update_payment_status(db, payment_id, data.payment_status, data.payment_reference, admin["user_id"])
