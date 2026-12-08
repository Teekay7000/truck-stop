
from fastapi import HTTPException, status
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session


def get_driver_profile(db: Session, user_id: int):
    result = db.execute(
        text("""
            SELECT
                driver_id,
                user_id,
                company_id,
                licence_number,
                licence_code,
                professional_driving_permit,
                pdp_expiry_date
            FROM drivers
            WHERE user_id = :user_id
        """),
        {"user_id": user_id}
    ).mappings().first()

    return dict(result) if result else None


def create_driver_profile(db: Session, user_id: int, data):
    if get_driver_profile(db, user_id):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Driver profile already exists."
        )

    if data.company_id is not None:
        company = db.execute(
            text("SELECT company_id FROM companies WHERE company_id = :company_id"),
            {"company_id": data.company_id}
        ).first()

        if not company:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Company not found."
            )

    try:
        result = db.execute(
            text("""
                INSERT INTO drivers (
                    user_id,
                    company_id,
                    licence_number,
                    licence_code,
                    professional_driving_permit,
                    pdp_expiry_date
                )
                VALUES (
                    :user_id,
                    :company_id,
                    :licence_number,
                    :licence_code,
                    :professional_driving_permit,
                    :pdp_expiry_date
                )
                RETURNING
                    driver_id,
                    user_id,
                    company_id,
                    licence_number,
                    licence_code,
                    professional_driving_permit,
                    pdp_expiry_date
            """),
            {
                "user_id": user_id,
                **data.model_dump()
            }
        ).mappings().one()

        db.commit()
        return dict(result)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This licence number is already registered."
        )


def update_driver_profile(db: Session, user_id: int, data):
    profile = get_driver_profile(db, user_id)

    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Driver profile not found."
        )

    updates = data.model_dump(exclude_unset=True)

    if not updates:
        return profile

    if "company_id" in updates and updates["company_id"] is not None:
        company = db.execute(
            text("SELECT company_id FROM companies WHERE company_id = :company_id"),
            {"company_id": updates["company_id"]}
        ).first()

        if not company:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Company not found."
            )

    allowed_fields = {
        "licence_number",
        "licence_code",
        "professional_driving_permit",
        "pdp_expiry_date",
        "company_id"
    }

    updates = {
        key: value
        for key, value in updates.items()
        if key in allowed_fields
    }

    assignments = ", ".join(
        f"{column} = :{column}"
        for column in updates
    )

    try:
        result = db.execute(
            text(f"""
                UPDATE drivers
                SET {assignments}
                WHERE user_id = :user_id
                RETURNING
                    driver_id,
                    user_id,
                    company_id,
                    licence_number,
                    licence_code,
                    professional_driving_permit,
                    pdp_expiry_date
            """),
            {**updates, "user_id": user_id}
        ).mappings().one()

        db.commit()
        return dict(result)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The licence number is already registered."
        )
