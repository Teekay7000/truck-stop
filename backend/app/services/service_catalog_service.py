from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.services.audit_service import write_audit_log


def list_stop_services(db: Session, truck_stop_id: int):
    stop = db.execute(
        text("SELECT truck_stop_id FROM truck_stops WHERE truck_stop_id=:id AND approval_status='approved' AND is_active=TRUE"),
        {"id": truck_stop_id}
    ).first()
    if not stop:
        raise HTTPException(status_code=404, detail="Truck stop not found.")
    rows = db.execute(text("""
        SELECT service_id, truck_stop_id, service_name, description, price, is_available
        FROM services
        WHERE truck_stop_id=:id AND is_available=TRUE
        ORDER BY service_name
    """), {"id": truck_stop_id}).mappings().all()
    return [dict(row) for row in rows]


def list_services_admin(db: Session):
    rows = db.execute(text("""
        SELECT s.service_id, s.truck_stop_id, s.service_name, s.description,
               s.price, s.is_available, ts.name AS truck_stop_name
        FROM services s
        JOIN truck_stops ts ON ts.truck_stop_id=s.truck_stop_id
        ORDER BY ts.name, s.service_name
    """)).mappings().all()
    return [dict(row) for row in rows]


def create_service(db: Session, data, user_id: int):
    if not db.execute(text("SELECT 1 FROM truck_stops WHERE truck_stop_id=:id"), {"id": data.truck_stop_id}).first():
        raise HTTPException(status_code=404, detail="Truck stop not found.")
    try:
        row = db.execute(text("""
            INSERT INTO services (truck_stop_id, service_name, description, price, is_available)
            VALUES (:truck_stop_id, :service_name, :description, :price, :is_available)
            RETURNING service_id, truck_stop_id, service_name, description, price, is_available
        """), data.model_dump()).mappings().one()
        write_audit_log(db, user_id, "create", "service", row["service_id"], "Created truck stop service.")
        db.commit()
        return dict(row)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Service could not be created due to a database constraint.")


def update_service(db: Session, service_id: int, data, user_id: int):
    updates = data.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No service changes were provided.")
    row = db.execute(text("""
        UPDATE services SET
            service_name=COALESCE(:service_name, service_name),
            description=CASE WHEN :description_set THEN :description ELSE description END,
            price=COALESCE(:price, price),
            is_available=COALESCE(:is_available, is_available)
        WHERE service_id=:service_id
        RETURNING service_id, truck_stop_id, service_name, description, price, is_available
    """), {
        "service_id": service_id,
        "service_name": updates.get("service_name"),
        "description": updates.get("description"),
        "description_set": "description" in updates,
        "price": updates.get("price"),
        "is_available": updates.get("is_available")
    }).mappings().first()
    if not row:
        db.rollback()
        raise HTTPException(status_code=404, detail="Service not found.")
    write_audit_log(db, user_id, "update", "service", service_id, "Updated truck stop service.")
    db.commit()
    return dict(row)


def delete_service(db: Session, service_id: int, user_id: int):
    row = db.execute(text("""
        UPDATE services SET is_available=FALSE
        WHERE service_id=:id
        RETURNING service_id
    """), {"id": service_id}).first()
    if not row:
        raise HTTPException(status_code=404, detail="Service not found.")
    write_audit_log(db, user_id, "deactivate", "service", service_id, "Deactivated truck stop service.")
    db.commit()
    return {"message": "Service made unavailable successfully."}
