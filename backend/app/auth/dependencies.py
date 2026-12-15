
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db


bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db)
):
    authentication_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication required.",
        headers={"WWW-Authenticate": "Bearer"}
    )

    if credentials is None:
        raise authentication_error

    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM]
        )

        subject = payload.get("sub")

        if not subject:
            raise authentication_error

        user_id = int(subject)

    except (JWTError, ValueError, TypeError):
        raise authentication_error

    user = db.execute(
        text("""
            SELECT
                u.user_id,
                u.first_name,
                u.last_name,
                u.email,
                u.phone_number,
                u.is_active,
                r.role_name AS role
            FROM users u
            INNER JOIN user_roles ur
                ON ur.user_id = u.user_id
            INNER JOIN roles r
                ON r.role_id = ur.role_id
            WHERE u.user_id = :user_id
        """),
        {"user_id": user_id}
    ).mappings().first()

    if not user or not user["is_active"]:
        raise authentication_error

    return dict(user)


def require_admin(
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "system_admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="System administrator access required."
        )

    return current_user


def require_driver(
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "driver":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Driver access required."
        )

    return current_user
