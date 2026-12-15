
from fastapi import HTTPException, status
from sqlalchemy import text
from sqlalchemy.orm import Session


def get_truck_stops(db: Session):
    results = db.execute(
        text("""
            SELECT
                ts.truck_stop_id,
                ts.name,
                ts.description,
                ts.address,
                ts.city,
                ts.province,
                ts.postal_code,
                ts.latitude,
                ts.longitude,
                ts.contact_number,
                ts.total_parking_capacity,
                ts.approval_status,
                ts.is_active,
                COUNT(ps.parking_space_id) FILTER (
                    WHERE ps.is_active = TRUE
                ) AS total_spaces,
                COUNT(ps.parking_space_id) FILTER (
                    WHERE ps.is_active = TRUE
                    AND NOT EXISTS (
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
                ) AS available_spaces
            FROM truck_stops ts
            LEFT JOIN parking_spaces ps
                ON ps.truck_stop_id = ts.truck_stop_id
            WHERE ts.approval_status = 'approved'
              AND ts.is_active = TRUE
            GROUP BY ts.truck_stop_id
            ORDER BY ts.name
        """)
    ).mappings().all()

    return [dict(row) for row in results]


def get_nearby_truck_stops(
    db: Session,
    latitude: float,
    longitude: float,
    radius_km: float
):
    results = db.execute(
        text("""
            WITH nearby AS (
                SELECT
                    ts.truck_stop_id,
                    ts.name,
                    ts.description,
                    ts.address,
                    ts.city,
                    ts.province,
                    ts.postal_code,
                    ts.latitude,
                    ts.longitude,
                    ts.contact_number,
                    ts.total_parking_capacity,
                    (
                        6371 * 2 * ASIN(
                            SQRT(
                                LEAST(
                                    1.0,
                                    POWER(SIN(RADIANS(ts.latitude - :latitude) / 2), 2)
                                    + COS(RADIANS(:latitude))
                                    * COS(RADIANS(ts.latitude))
                                    * POWER(SIN(RADIANS(ts.longitude - :longitude) / 2), 2)
                                )
                            )
                        )
                    ) AS distance_km
                FROM truck_stops ts
                WHERE ts.approval_status = 'approved'
                  AND ts.is_active = TRUE
                  AND ts.latitude IS NOT NULL
                  AND ts.longitude IS NOT NULL
            )
            SELECT
                n.*,
                COUNT(ps.parking_space_id) FILTER (
                    WHERE ps.is_active = TRUE
                ) AS total_spaces,
                COUNT(ps.parking_space_id) FILTER (
                    WHERE ps.is_active = TRUE
                    AND NOT EXISTS (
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
                ) AS available_spaces
            FROM nearby n
            LEFT JOIN parking_spaces ps
                ON ps.truck_stop_id = n.truck_stop_id
            WHERE n.distance_km <= :radius_km
            GROUP BY
                n.truck_stop_id,
                n.name,
                n.description,
                n.address,
                n.city,
                n.province,
                n.postal_code,
                n.latitude,
                n.longitude,
                n.contact_number,
                n.total_parking_capacity,
                n.distance_km
            ORDER BY n.distance_km ASC
        """),
        {
            "latitude": latitude,
            "longitude": longitude,
            "radius_km": radius_km
        }
    ).mappings().all()

    return [dict(row) for row in results]


def search_truck_stops(db: Session, query: str):
    search_term = f"%{query.strip()}%"

    results = db.execute(
        text("""
            SELECT
                ts.truck_stop_id,
                ts.name,
                ts.description,
                ts.address,
                ts.city,
                ts.province,
                ts.postal_code,
                ts.latitude,
                ts.longitude,
                ts.contact_number,
                ts.total_parking_capacity,
                COUNT(ps.parking_space_id) FILTER (
                    WHERE ps.is_active = TRUE
                ) AS total_spaces,
                COUNT(ps.parking_space_id) FILTER (
                    WHERE ps.is_active = TRUE
                    AND NOT EXISTS (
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
                ) AS available_spaces
            FROM truck_stops ts
            LEFT JOIN parking_spaces ps
                ON ps.truck_stop_id = ts.truck_stop_id
            WHERE ts.approval_status = 'approved'
              AND ts.is_active = TRUE
              AND (
                  ts.name ILIKE :search_term
                  OR ts.city ILIKE :search_term
                  OR ts.province ILIKE :search_term
                  OR ts.address ILIKE :search_term
              )
            GROUP BY ts.truck_stop_id
            ORDER BY ts.name
        """),
        {"search_term": search_term}
    ).mappings().all()

    return [dict(row) for row in results]


def get_truck_stop(db: Session, truck_stop_id: int):
    result = db.execute(
        text("""
            SELECT
                ts.truck_stop_id,
                ts.name,
                ts.description,
                ts.address,
                ts.city,
                ts.province,
                ts.postal_code,
                ts.latitude,
                ts.longitude,
                ts.contact_number,
                ts.total_parking_capacity,
                COUNT(ps.parking_space_id) FILTER (
                    WHERE ps.is_active = TRUE
                ) AS total_spaces,
                COUNT(ps.parking_space_id) FILTER (
                    WHERE ps.is_active = TRUE
                    AND NOT EXISTS (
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
                ) AS available_spaces
            FROM truck_stops ts
            LEFT JOIN parking_spaces ps
                ON ps.truck_stop_id = ts.truck_stop_id
            WHERE ts.truck_stop_id = :truck_stop_id
              AND ts.approval_status = 'approved'
              AND ts.is_active = TRUE
            GROUP BY ts.truck_stop_id
        """),
        {"truck_stop_id": truck_stop_id}
    ).mappings().first()

    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Truck stop not found."
        )

    return dict(result)


def create_truck_stop(db: Session, data):
    result = db.execute(
        text("""
            INSERT INTO truck_stops (
                name,
                description,
                address,
                city,
                province,
                postal_code,
                latitude,
                longitude,
                contact_number,
                total_parking_capacity,
                approval_status,
                is_active
            )
            VALUES (
                :name,
                :description,
                :address,
                :city,
                :province,
                :postal_code,
                :latitude,
                :longitude,
                :contact_number,
                :total_parking_capacity,
                :approval_status,
                TRUE
            )
            RETURNING
                truck_stop_id,
                name,
                description,
                address,
                city,
                province,
                postal_code,
                latitude,
                longitude,
                contact_number,
                total_parking_capacity,
                approval_status,
                is_active
        """),
        data.model_dump()
    ).mappings().one()

    db.commit()

    return dict(result)


   
