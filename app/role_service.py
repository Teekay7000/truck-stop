from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Role, UserRole

PUBLIC_ROLES = {"driver", "truck_stop_operator"}


def get_user_roles(db: Session, user_id: int) -> list[str]:
    rows = (
        db.query(Role.role_name)
        .join(UserRole, UserRole.role_id == Role.role_id)
        .filter(UserRole.user_id == user_id)
        .all()
    )
    return [row[0] for row in rows]


def get_user_role(db: Session, user_id: int) -> str | None:
    roles = get_user_roles(db, user_id)
    return roles[0] if roles else None


def assign_public_role(db: Session, user_id: int, role_name: str) -> UserRole:
    if role_name not in PUBLIC_ROLES:
        raise HTTPException(status_code=400, detail="This role cannot be selected during public registration.")
    role = db.query(Role).filter(Role.role_name == role_name).first()
    if not role:
        raise HTTPException(status_code=500, detail=f"The {role_name} role is not configured in the database.")
    existing = db.query(UserRole).filter(UserRole.user_id == user_id).first()
    if existing:
        raise HTTPException(status_code=409, detail="This account already has a role.")
    record = UserRole(user_id=user_id, role_id=role.role_id)
    try:
        db.add(record)
        db.commit()
        db.refresh(record)
        return record
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="A role has already been assigned to this account.")


def replace_user_role(db: Session, user_id: int, role_name: str) -> UserRole:
    if role_name not in PUBLIC_ROLES:
        raise HTTPException(status_code=400, detail="Invalid operator role.")
    role = db.query(Role).filter(Role.role_name == role_name).first()
    if not role:
        raise HTTPException(status_code=500, detail=f"The {role_name} role is not configured.")
    record = db.query(UserRole).filter(UserRole.user_id == user_id).first()
    if record:
        current_role = db.query(Role.role_name).filter(Role.role_id == record.role_id).scalar()
        if current_role == "system_admin":
            raise HTTPException(status_code=409, detail="A system administrator role cannot be replaced through this endpoint.")
        record.role_id = role.role_id
    else:
        record = UserRole(user_id=user_id, role_id=role.role_id)
        db.add(record)
    try:
        db.commit()
        db.refresh(record)
        return record
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Could not update the user's role.")
