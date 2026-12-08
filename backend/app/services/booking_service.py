
from fastapi import HTTPException, status
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session


def create_booking(db: Session, user_id: int, data):
    # Find the driver's database record.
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
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Driver profile not found. Complete your driver profile first."
        )

    driver_id = driver["driver_id"]

    # Confirm that the selected truck belongs to this driver.
    truck = db.execute(
        text("""
            SELECT truck_id
            FROM trucks
            WHERE truck_id = :truck_id
              AND driver_id = :driver_id
              AND is_active = TRUE
        """),
        {
            "truck_id": data.truck_id,
            "driver_id": driver_id
        }
    ).mappings().first()

    if not truck:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active truck not found for this driver."
        )

    # If a parking space was selected, verify that it belongs to the requested stop.
    if data.parking_space_id is not None:
        selected_space = db.execute(
            text("""
                SELECT parking_space_id
                FROM parking_spaces
                WHERE parking_space_id = :parking_space_id
                  AND truck_stop_id = :truck_stop_id
                  AND is_active = TRUE
            """),
            {
                "parking_space_id": data.parking_space_id,
                "truck_stop_id": data.truck_stop_id
            }
        ).mappings().first()

        if not selected_space:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="The selected parking space does not belong to this truck stop or is inactive."
            )

    # Find an available space at the requested stop first.
    # If the requested stop is full, search other approved stops.
    available_space = db.execute(
        text("""
            WITH requested_stop AS (
                SELECT latitude, longitude
                FROM truck_stops
                WHERE truck_stop_id = :truck_stop_id
                  AND approval_status = 'approved'
                  AND is_active = TRUE
            ),
            available_spaces AS (
                SELECT
                    ps.parking_space_id,
                    ps.truck_stop_id,
                    ps.space_number,
                    ps.space_type,
                    ts.name AS truck_stop_name,
                    ts.address,
                    ts.city,
                    ts.province,
                    CASE
                        WHEN ts.truck_stop_id = :truck_stop_id THEN 0
                        ELSE 1
                    END AS stop_priority,
                    CASE
                        WHEN ps.parking_space_id = :parking_space_id THEN 0
                        ELSE 1
                    END AS space_priority,
                    CASE
                        WHEN rs.latitude IS NULL
                          OR rs.longitude IS NULL
                          OR ts.latitude IS NULL
                          OR ts.longitude IS NULL
                        THEN NULL
                        ELSE (
                            6371 * 2 * ASIN(
                                SQRT(
                                    LEAST(
                                        1.0,
                                        POWER(
                                            SIN(RADIANS(ts.latitude - rs.latitude) / 2),
                                            2
                                        )
                                        + COS(RADIANS(rs.latitude))
                                        * COS(RADIANS(ts.latitude))
                                        * POWER(
                                            SIN(RADIANS(ts.longitude - rs.longitude) / 2),
                                            2
                                        )
                                    )
                                )
                            )
                        )
                    END AS distance_km
                FROM parking_spaces ps
                JOIN truck_stops ts
                    ON ts.truck_stop_id = ps.truck_stop_id
                CROSS JOIN requested_stop rs
                WHERE ps.is_active = TRUE
                  AND ts.is_active = TRUE
                  AND ts.approval_status = 'approved'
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
            )
            SELECT *
            FROM available_spaces
            ORDER BY
                stop_priority,
                space_priority,
                distance_km ASC NULLS LAST,
                truck_stop_name,
                space_number
            LIMIT 1
        """),
        {
            "truck_stop_id": data.truck_stop_id,
            "parking_space_id": data.parking_space_id,
            "arrival_time": data.arrival_time,
            "departure_time": data.departure_time
        }
    ).mappings().first()

    if not available_space:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="No approved truck stop has an available parking space for the requested period."
        )

    # Save the booking.
    try:
        booking = db.execute(
            text("""
                INSERT INTO bookings (
                    driver_id,
                    truck_id,
                    truck_stop_id,
                    parking_space_id,
                    arrival_time,
                    departure_time,
                    booking_status,
                    total_amount
                )
                VALUES (
                    :driver_id,
                    :truck_id,
                    :truck_stop_id,
                    :parking_space_id,
                    :arrival_time,
                    :departure_time,
                    'confirmed',
                    0.00
                )
                RETURNING
                    booking_id,
                    driver_id,
                    truck_id,
                    truck_stop_id,
                    parking_space_id,
                    arrival_time,
                    departure_time,
                    booking_status,
                    total_amount
            """),
            {
                "driver_id": driver_id,
                "truck_id": data.truck_id,
                "truck_stop_id": available_space["truck_stop_id"],
                "parking_space_id": available_space["parking_space_id"],
                "arrival_time": data.arrival_time,
                "departure_time": data.departure_time
            }
        ).mappings().one()

        db.commit()

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This parking space has just been booked for an overlapping period. Please try again."
        )

    return {
        **dict(booking),
        "truck_stop_name": available_space["truck_stop_name"],
        "space_number": available_space["space_number"],
        "distance_km": available_space["distance_km"],
        "alternative_selected": (
            available_space["truck_stop_id"] != data.truck_stop_id
        ),
        "message": (
            "Your booking is confirmed at the selected truck stop."
            if available_space["truck_stop_id"] == data.truck_stop_id
            else "The selected truck stop was full. Your booking is confirmed at the nearest available alternative."
        )
    }


def get_driver_bookings(db: Session, user_id: int):
    results = db.execute(
        text("""
            SELECT
                b.booking_id,
                b.driver_id,
                b.truck_id,
                b.truck_stop_id,
                b.parking_space_id,
                b.arrival_time,
                b.departure_time,
                b.booking_status,
                b.total_amount,
                b.checked_in_at,
                b.checked_out_at,
                b.created_at,
                b.updated_at,
                ts.name AS truck_stop_name,
                ts.address,
                ts.city,
                ts.province,
                ps.space_number,
                t.registration_number
            FROM bookings b
            JOIN drivers d
                ON d.driver_id = b.driver_id
            JOIN truck_stops ts
                ON ts.truck_stop_id = b.truck_stop_id
            JOIN parking_spaces ps
                ON ps.parking_space_id = b.parking_space_id
            JOIN trucks t
                ON t.truck_id = b.truck_id
            WHERE d.user_id = :user_id
            ORDER BY b.created_at DESC
        """),
        {"user_id": user_id}
    ).mappings().all()

    return [dict(row) for row in results]


def get_driver_booking(db: Session, user_id: int, booking_id: int):
    result = db.execute(
        text("""
            SELECT
                b.booking_id,
                b.driver_id,
                b.truck_id,
                b.truck_stop_id,
                b.parking_space_id,
                b.arrival_time,
                b.departure_time,
                b.booking_status,
                b.total_amount,
                b.checked_in_at,
                b.checked_out_at,
                b.created_at,
                b.updated_at,
                ts.name AS truck_stop_name,
                ts.address,
                ts.city,
                ts.province,
                ps.space_number,
                t.registration_number
            FROM bookings b
            JOIN drivers d
                ON d.driver_id = b.driver_id
            JOIN truck_stops ts
                ON ts.truck_stop_id = b.truck_stop_id
            JOIN parking_spaces ps
                ON ps.parking_space_id = b.parking_space_id
            JOIN trucks t
                ON t.truck_id = b.truck_id
            WHERE b.booking_id = :booking_id
              AND d.user_id = :user_id
        """),
        {
            "booking_id": booking_id,
            "user_id": user_id
        }
    ).mappings().first()

    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Booking not found."
        )

    # Return the booking record.
    return dict(result)


def _get_booking_for_update(db: Session, user_id: int, booking_id: int):
    # Lock the booking row to prevent concurrent status changes.
    result = db.execute(
        text("""
            SELECT
                b.booking_id,
                b.booking_status,
                b.arrival_time,
                b.departure_time,
                b.checked_in_at,
                b.checked_out_at,
                b.arrival_time <= CURRENT_TIMESTAMP AS arrival_started,
                b.departure_time > CURRENT_TIMESTAMP AS before_departure
            FROM bookings b
            JOIN drivers d
                ON d.driver_id = b.driver_id
            WHERE b.booking_id = :booking_id
              AND d.user_id = :user_id
            FOR UPDATE OF b
        """),
        {
            "booking_id": booking_id,
            "user_id": user_id
        }
    ).mappings().first()

    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Booking not found."
        )

    return dict(result)


def cancel_booking(db: Session, user_id: int, booking_id: int):
    booking = _get_booking_for_update(db, user_id, booking_id)

    if booking["booking_status"] not in ("pending", "confirmed"):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only pending or confirmed bookings can be cancelled."
        )

    if booking["arrival_started"]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A booking cannot be cancelled after its arrival time has started."
        )

    db.execute(
        text("""
            UPDATE bookings
            SET booking_status = 'cancelled',
                updated_at = CURRENT_TIMESTAMP
            WHERE booking_id = :booking_id
        """),
        {"booking_id": booking_id}
    )

    db.commit()

    return get_driver_booking(db, user_id, booking_id)


def check_in_booking(db: Session, user_id: int, booking_id: int):
    booking = _get_booking_for_update(db, user_id, booking_id)

    if booking["booking_status"] != "confirmed":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only confirmed bookings can be checked in."
        )

    if not booking["arrival_started"]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Check-in is not available before the booking arrival time."
        )

    if not booking["before_departure"]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The booking departure time has passed. Check-in is no longer available."
        )

    db.execute(
        text("""
            UPDATE bookings
            SET booking_status = 'checked_in',
                checked_in_at = CURRENT_TIMESTAMP,
                updated_at = CURRENT_TIMESTAMP
            WHERE booking_id = :booking_id
        """),
        {"booking_id": booking_id}
    )

    db.commit()

    return get_driver_booking(db, user_id, booking_id)


def check_out_booking(db: Session, user_id: int, booking_id: int):
    booking = _get_booking_for_update(db, user_id, booking_id)

    if booking["booking_status"] != "checked_in":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only checked-in bookings can be checked out."
        )

    db.execute(
        text("""
            UPDATE bookings
            SET booking_status = 'completed',
                checked_out_at = CURRENT_TIMESTAMP,
                updated_at = CURRENT_TIMESTAMP
            WHERE booking_id = :booking_id
        """),
        {"booking_id": booking_id}
    )

    db.commit()

    return get_driver_booking(db, user_id, booking_id)
