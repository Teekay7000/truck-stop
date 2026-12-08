
from fastapi import HTTPException, status
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session


TRUCK_FIELDS = {
    "registration_number",
    "make",
    "model",
    "year",
    "truck_type",
    "maximum_weight"
}


def get_driver_record(db: Session, user_id: int):
    driver = db.execute(
        text("""
            SELECT driver_id, company_id
            FROM drivers
            WHERE user_id = :user_id
        """),
        {"user_id": user_id}
    ).mappings().first()

    if not driver:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Complete your driver profile before managing trucks."
        )

    return dict(driver)


def get_driver_trucks(db: Session, user_id: int):
    driver = get_driver_record(db, user_id)

    result = db.execute(
        text("""
            SELECT
                truck_id,
                driver_id,
                company_id,
                registration_number,
                make,
                model,
                year,
                truck_type,
                maximum_weight,
                is_active
            FROM trucks
            WHERE driver_id = :driver_id
            ORDER BY truck_id DESC
        """),
        {"driver_id": driver["driver_id"]}
    ).mappings().all()

    return [dict(truck) for truck in result]


def create_truck(db: Session, user_id: int, data):
    driver = get_driver_record(db, user_id)

    try:
        result = db.execute(
            text("""
                INSERT INTO trucks (
                    driver_id,
                    company_id,
                    registration_number,
                    make,
                    model,
                    year,
                    truck_type,
                    maximum_weight
                )
                VALUES (
                    :driver_id,
                    :company_id,
                    :registration_number,
                    :make,
                    :model,
                    :year,
                    :truck_type,
                    :maximum_weight
                )
                RETURNING
                    truck_id,
                    driver_id,
                    company_id,
                    registration_number,
                    make,
                    model,
                    year,
                    truck_type,
                    maximum_weight,
                    is_active
            """),
            {
                "driver_id": driver["driver_id"],
                "company_id": driver["company_id"],
                **data.model_dump()
            }
        ).mappings().one()

        db.commit()
        return dict(result)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A truck with this registration number already exists."
        )


def update_truck(db: Session, user_id: int, truck_id: int, data):
    driver = get_driver_record(db, user_id)

    updates = data.model_dump(exclude_unset=True)

    updates = {
        key: value
        for key, value in updates.items()
        if key in TRUCK_FIELDS
    }

    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No valid truck details were provided."
        )

    truck = db.execute(
        text("""
            SELECT truck_id
            FROM trucks
            WHERE truck_id = :truck_id
              AND driver_id = :driver_id
        """),
        {
            "truck_id": truck_id,
            "driver_id": driver["driver_id"]
        }
    ).first()

    if not truck:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Truck not found."
        )

    assignments = ", ".join(
        f"{field} = :{field}"
        for field in updates
    )

    try:
        result = db.execute(
            text(f"""
                UPDATE trucks
                SET {assignments}
                WHERE truck_id = :truck_id
                  AND driver_id = :driver_id
                RETURNING
                    truck_id,
                    driver_id,
                    company_id,
                    registration_number,
                    make,
                    model,
                    year,
                    truck_type,
                    maximum_weight,
                    is_active
            """),
            {
                **updates,
                "truck_id": truck_id,
                "driver_id": driver["driver_id"]
            }
        ).mappings().one()

        db.commit()
        return dict(result)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A truck with this registration number already exists."
        )


def deactivate_truck(db: Session, user_id: int, truck_id: int):
    driver = get_driver_record(db, user_id)

    result = db.execute(
        text("""
            UPDATE trucks
            SET is_active = FALSE
            WHERE truck_id = :truck_id
              AND driver_id = :driver_id
              AND is_active = TRUE
            RETURNING truck_id
        """),
        {
            "truck_id": truck_id,
            "driver_id": driver["driver_id"]
        }
    ).first()

    if not result:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active truck not found."
        )

    db.commit()

    return {"message": "Truck deactivated successfully."}
