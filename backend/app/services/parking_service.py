
from fastapi import HTTPException, status
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session


def get_admin_parking_spaces(db: Session):
    results = db.execute(
        text("""
            SELECT
                ps.parking_space_id,
                ps.truck_stop_id,
                ts.name AS truck_stop_name,
                ps.space_number,
                ps.space_type,
                ps.is_active,
                CASE
                    WHEN EXISTS (
                        SELECT 1
                        FROM bookings b
                        WHERE b.parking_space_id = ps.parking_space_id
                          AND b.booking_status IN (
                              'pending',
                              'confirmed',
                              'checked_in'
                          )
                          AND b.arrival_time <= CURRENT_TIMESTAMP
                          AND b.departure_time > CURRENT_TIMESTAMP
                    )
                    THEN TRUE
                    ELSE FALSE
                END AS is_occupied
            FROM parking_spaces ps
            INNER JOIN truck_stops ts
                ON ts.truck_stop_id = ps.truck_stop_id
            ORDER BY ts.name, ps.space_number
        """)
    ).mappings().all()

    return [dict(row) for row in results]


def create_parking_space(db: Session, data):
    try:
        # Lock the truck stop while checking its configured capacity.
        stop = db.execute(
            text("""
                SELECT truck_stop_id, total_parking_capacity
                FROM truck_stops
                WHERE truck_stop_id = :truck_stop_id
                FOR UPDATE
            """),
            {"truck_stop_id": data.truck_stop_id}
        ).mappings().first()

        if not stop:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Truck stop not found."
            )

        existing_count = db.execute(
            text("""
                SELECT COUNT(*)
                FROM parking_spaces
                WHERE truck_stop_id = :truck_stop_id
            """),
            {"truck_stop_id": data.truck_stop_id}
        ).scalar_one()

        if existing_count >= stop["total_parking_capacity"]:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The truck stop has reached its configured parking capacity."
            )

        result = db.execute(
            text("""
                INSERT INTO parking_spaces (
                    truck_stop_id,
                    space_number,
                    space_type,
                    is_active
                )
                VALUES (
                    :truck_stop_id,
                    :space_number,
                    :space_type,
                    TRUE
                )
                RETURNING
                    parking_space_id,
                    truck_stop_id,
                    space_number,
                    space_type,
                    is_active
            """),
            data.model_dump()
        ).mappings().one()

        db.commit()

        return dict(result)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="That space number already exists at this truck stop."
        )

    except Exception:
        db.rollback()
        raise


def update_parking_space(db: Session, parking_space_id: int, data):
    updates = data.model_dump(exclude_unset=True)

    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No parking-space changes were provided."
        )

    allowed_fields = {"space_number", "space_type", "is_active"}
    updates = {
        key: value
        for key, value in updates.items()
        if key in allowed_fields
    }

    existing = db.execute(
        text("""
            SELECT parking_space_id
            FROM parking_spaces
            WHERE parking_space_id = :parking_space_id
        """),
        {"parking_space_id": parking_space_id}
    ).first()

    if not existing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Parking space not found."
        )

    assignments = ", ".join(
        f"{field} = :{field}"
        for field in updates
    )

    try:
        result = db.execute(
            text(f"""
                UPDATE parking_spaces
                SET {assignments}
                WHERE parking_space_id = :parking_space_id
                RETURNING
                    parking_space_id,
                    truck_stop_id,
                    space_number,
                    space_type,
                    is_active
            """),
            {
                **updates,
                "parking_space_id": parking_space_id
            }
        ).mappings().one()

        db.commit()
        return dict(result)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="That space number already exists at this truck stop."
        )


def get_available_parking_spaces(
    db: Session,
    truck_stop_id: int,
    arrival_time,
    departure_time
):
    if arrival_time.tzinfo is None or departure_time.tzinfo is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Arrival and departure times must include a timezone."
        )

    if departure_time <= arrival_time:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Departure time must be after arrival time."
        )

    stop = db.execute(
        text("""
            SELECT truck_stop_id
            FROM truck_stops
            WHERE truck_stop_id = :truck_stop_id
              AND approval_status = 'approved'
              AND is_active = TRUE
        """),
        {"truck_stop_id": truck_stop_id}
    ).first()

    if not stop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Approved truck stop not found."
        )

    results = db.execute(
        text("""
            SELECT
                ps.parking_space_id,
                ps.truck_stop_id,
                ps.space_number,
                ps.space_type,
                ps.is_active
            FROM parking_spaces ps
            WHERE ps.truck_stop_id = :truck_stop_id
              AND ps.is_active = TRUE
              AND NOT EXISTS (
                  SELECT 1
                  FROM bookings b
                  WHERE b.parking_space_id = ps.parking_space_id
                    AND b.booking_status IN (
                        'pending',
                        'confirmed',
                        'checked_in'
                    )
                    AND b.arrival_time < :departure_time
                    AND b.departure_time > :arrival_time
              )
            ORDER BY ps.space_number
        """),
        {
            "truck_stop_id": truck_stop_id,
            "arrival_time": arrival_time,
            "departure_time": departure_time
        }
    ).mappings().all()

    return [dict(row) for row in results]
