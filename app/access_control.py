from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import TruckStopOperator, User
from app.role_service import get_user_roles


def require_roles(*allowed_roles: str):
    def role_checker(
        current_user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ) -> User:
        roles = get_user_roles(db, current_user.user_id)
        if not any(role in allowed_roles for role in roles):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource.",
            )
        return current_user
    return role_checker


def require_driver(current_user: User = Depends(require_roles("driver"))) -> User:
    return current_user


def require_operator(current_user: User = Depends(require_roles("truck_stop_operator"))) -> User:
    return current_user


def require_system_admin(current_user: User = Depends(require_roles("system_admin"))) -> User:
    return current_user


def verify_truck_stop_access(db: Session, user_id: int, truck_stop_id: int) -> TruckStopOperator:
    assignment = db.query(TruckStopOperator).filter(
        TruckStopOperator.user_id == user_id,
        TruckStopOperator.truck_stop_id == truck_stop_id,
    ).first()
    if not assignment:
        raise HTTPException(status_code=403, detail="You do not manage this truck stop.")
    return assignment
