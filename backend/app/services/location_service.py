
from fastapi import HTTPException, status
from sqlalchemy import text
from sqlalchemy.orm import Session


def update_driver_location(
    db: Session,
    user_id: int,
    latitude: float,
    longitude: float
):
    driver = db.execute(
        text("""
            SELECT driver_id
            FROM drivers
            WHERE user_id = :user_id
        """),
        {"user_id": user_id}
    ).mappings().first()

    if not driver:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Complete your driver profile before sharing your location."
        )

    result = db.execute(
        text("""
            INSERT INTO driver_locations (
                driver_id,
                latitude,
                longitude,
                updated_at
            )
            VALUES (
                :driver_id,
                :latitude,
                :longitude,
                CURRENT_TIMESTAMP
            )
            ON CONFLICT (driver_id)
            DO UPDATE SET
                latitude = EXCLUDED.latitude,
                longitude = EXCLUDED.longitude,
                updated_at = CURRENT_TIMESTAMP
            RETURNING driver_id, latitude, longitude
        """),
        {
            "driver_id": driver["driver_id"],
            "latitude": latitude,
            "longitude": longitude
        }
    ).mappings().one()

    db.commit()

    return dict(result)
