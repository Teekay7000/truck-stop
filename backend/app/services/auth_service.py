
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from fastapi import HTTPException, status

from app.auth.security import hash_password, verify_password


def register_driver(db: Session, user_data):
    email = str(user_data.email).lower().strip()

    existing_user = db.execute(
        text("""
            SELECT user_id
            FROM users
            WHERE LOWER(email) = :email
        """),
        {"email": email}
    ).mappings().first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists."
        )

    role = db.execute(
        text("""
            SELECT role_id
            FROM roles
            WHERE role_name = 'driver'
        """)
    ).mappings().first()

    if not role:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Driver role is not configured in the database."
        )

    try:
        result = db.execute(
            text("""
                INSERT INTO users (
                    first_name,
                    last_name,
                    email,
                    phone_number,
                    password_hash
                )
                VALUES (
                    :first_name,
                    :last_name,
                    :email,
                    :phone_number,
                    :password_hash
                )
                RETURNING
                    user_id,
                    first_name,
                    last_name,
                    email,
                    phone_number
            """),
            {
                "first_name": user_data.first_name.strip(),
                "last_name": user_data.last_name.strip(),
                "email": email,
                "phone_number": user_data.phone_number,
                "password_hash": hash_password(user_data.password)
            }
        ).mappings().first()

        db.execute(
            text("""
                INSERT INTO user_roles (user_id, role_id)
                VALUES (:user_id, :role_id)
            """),
            {
                "user_id": result["user_id"],
                "role_id": role["role_id"]
            }
        )

        db.commit()

        return {
            **dict(result),
            "role": "driver"
        }

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The account could not be created because some details already exist."
        )

    except Exception:
        db.rollback()
        raise


def authenticate_user(db: Session, email: str, password: str):
    normalized_email = email.lower().strip()

    user = db.execute(
        text("""
            SELECT
                u.user_id,
                u.first_name,
                u.last_name,
                u.email,
                u.phone_number,
                u.password_hash,
                u.is_active,
                r.role_name
            FROM users u
            INNER JOIN user_roles ur
                ON ur.user_id = u.user_id
            INNER JOIN roles r
                ON r.role_id = ur.role_id
            WHERE LOWER(u.email) = :email
        """),
        {"email": normalized_email}
    ).mappings().first()

    if not user or not verify_password(password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password."
        )

    if not user["is_active"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated."
        )

    return {
        "user_id": user["user_id"],
        "first_name": user["first_name"],
        "last_name": user["last_name"],
        "email": user["email"],
        "phone_number": user["phone_number"],
        "role": user["role_name"]
    }
