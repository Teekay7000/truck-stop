from fastapi import HTTPException, status
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.services.audit_service import write_audit_log


def list_stop_facilities(db: Session, truck_stop_id: int):
    stop = db.execute(
        text("SELECT truck_stop_id FROM truck_stops WHERE truck_stop_id=:id AND approval_status='approved' AND is_active=TRUE"),
        {"id": truck_stop_id}
    ).first()
    if not stop:
        raise HTTPException(status_code=404, detail="Truck stop not found.")
    rows = db.execute(
        text("""
            SELECT facility_id, truck_stop_id, facility_name, description, is_available
            FROM facilities
            WHERE truck_stop_id=:id AND is_available=TRUE
            ORDER BY facility_name
        """), {"id": truck_stop_id}
    ).mappings().all()
    return [dict(row) for row in rows]


def list_facilities_admin(db: Session):
    rows = db.execute(text("""
        SELECT f.facility_id, f.truck_stop_id, f.facility_name, f.description,
               f.is_available, ts.name AS truck_stop_name
        FROM facilities f
        JOIN truck_stops ts ON ts.truck_stop_id=f.truck_stop_id
        ORDER BY ts.name, f.facility_name
    """)).mappings().all()
    return [dict(row) for row in rows]


def create_facility(db: Session, data, user_id: int):
    stop = db.execute(
        text("SELECT truck_stop_id FROM truck_stops WHERE truck_stop_id=:id"),
        {"id": data.truck_stop_id}
    ).first()
    if not stop:
        raise HTTPException(status_code=404, detail="Truck stop not found.")
    try:
        row = db.execute(text("""
            INSERT INTO facilities (truck_stop_id, facility_name, description, is_available)
            VALUES (:truck_stop_id, :facility_name, :description, :is_available)
            RETURNING facility_id, truck_stop_id, facility_name, description, is_available
        """), data.model_dump()).mappings().one()
        write_audit_log(db, user_id, "create", "facility", row["facility_id"], "Created truck stop facility.")
        db.commit()
        return dict(row)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Facility could not be created due to a database constraint.")


def update_facility(db: Session, facility_id: int, data, user_id: int):
    updates = data.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No facility changes were provided.")
    allowed = {"facility_name", "description", "is_available"}
    updates = {key: value for key, value in updates.items() if key in allowed}
    row = db.execute(text("""
        UPDATE facilities SET
            facility_name = COALESCE(:facility_name, facility_name),
            description = CASE WHEN :description_set THEN :description ELSE description END,
            is_available = COALESCE(:is_available, is_available)
        WHERE facility_id=:facility_id
        RETURNING facility_id, truck_stop_id, facility_name, description, is_available
    """), {
        "facility_id": facility_id,
        "facility_name": updates.get("facility_name"),
        "description": updates.get("description"),
        "description_set": "description" in updates,
        "is_available": updates.get("is_available")
    }).mappings().first()
    if not row:
        db.rollback()
        raise HTTPException(status_code=404, detail="Facility not found.")
    write_audit_log(db, user_id, "update", "facility", facility_id, "Updated truck stop facility.")
    db.commit()
    return dict(row)


def delete_facility(db: Session, facility_id: int, user_id: int):
    row = db.execute(
        text("DELETE FROM facilities WHERE facility_id=:id RETURNING facility_id"),
        {"id": facility_id}
    ).first()
    if not row:
        raise HTTPException(status_code=404, detail="Facility not found.")
    write_audit_log(db, user_id, "delete", "facility", facility_id, "Deleted truck stop facility.")
    db.commit()
    return {"message": "Facility deleted successfully."}
