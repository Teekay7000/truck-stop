from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth.dependencies import require_admin
from app.database import get_db
from app.schemas.platform import UserStatusUpdate
from app.services.admin_service import (
    admin_list_users, admin_update_user_status, admin_list_drivers, admin_list_trucks
)

router = APIRouter(prefix="/admin", tags=["Admin - Users and Drivers"])


@router.get("/users")
def get_users(admin=Depends(require_admin), db: Session = Depends(get_db)):
    return admin_list_users(db)


@router.patch("/users/{user_id}/status")
def update_user_status(user_id: int, data: UserStatusUpdate, admin=Depends(require_admin), db: Session = Depends(get_db)):
    return admin_update_user_status(db, user_id, data.is_active, admin["user_id"])


@router.get("/drivers")
def get_drivers(admin=Depends(require_admin), db: Session = Depends(get_db)):
    return admin_list_drivers(db)


@router.get("/trucks")
def get_trucks(admin=Depends(require_admin), db: Session = Depends(get_db)):
    return admin_list_trucks(db)
