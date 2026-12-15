from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.auth.dependencies import require_driver, require_admin
from app.database import get_db
from app.schemas.platform import NotificationCreate, NotificationReadUpdate
from app.services.notification_service import (
    list_user_notifications, mark_notification_read,
    list_notifications_admin, create_notification
)

driver_router = APIRouter(prefix="/notifications", tags=["Notifications"])
admin_router = APIRouter(prefix="/admin/notifications", tags=["Admin - Notifications"])


@driver_router.get("")
def get_my_notifications(driver=Depends(require_driver), db: Session = Depends(get_db)):
    return list_user_notifications(db, driver["user_id"])


@driver_router.patch("/{notification_id}")
def update_my_notification(notification_id: int, data: NotificationReadUpdate, driver=Depends(require_driver), db: Session = Depends(get_db)):
    return mark_notification_read(db, driver["user_id"], notification_id, data.is_read)


@admin_router.get("")
def get_all_notifications(admin=Depends(require_admin), db: Session = Depends(get_db)):
    return list_notifications_admin(db)


@admin_router.post("", status_code=status.HTTP_201_CREATED)
def send_notification(data: NotificationCreate, admin=Depends(require_admin), db: Session = Depends(get_db)):
    return create_notification(db, data, admin["user_id"])
