from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.services.audit_service import write_audit_log


def admin_list_truck_stops(db: Session):
    rows = db.execute(text("""
        SELECT ts.truck_stop_id, ts.name, ts.description, ts.address, ts.city,
               ts.province, ts.postal_code, ts.latitude, ts.longitude,
               ts.contact_number, ts.total_parking_capacity, ts.approval_status,
               ts.is_active,
               COUNT(ps.parking_space_id) FILTER (WHERE ps.is_active=TRUE) AS active_spaces
        FROM truck_stops ts
        LEFT JOIN parking_spaces ps ON ps.truck_stop_id=ts.truck_stop_id
        GROUP BY ts.truck_stop_id
        ORDER BY ts.truck_stop_id DESC
    """)).mappings().all()
    return [dict(row) for row in rows]


def admin_update_truck_stop(db: Session, stop_id: int, data, user_id: int):
    updates = data.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No truck stop changes were provided.")
    allowed = {
        "name", "description", "address", "city", "province", "postal_code",
        "latitude", "longitude", "contact_number", "total_parking_capacity",
        "approval_status", "is_active"
    }
    updates = {key: value for key, value in updates.items() if key in allowed}
    if "total_parking_capacity" in updates:
        count = db.execute(text("""
            SELECT COUNT(*) FROM parking_spaces
            WHERE truck_stop_id=:id AND is_active=TRUE
        """), {"id": stop_id}).scalar_one()
        if updates["total_parking_capacity"] < count:
            raise HTTPException(status_code=409, detail="Capacity cannot be lower than the number of active parking spaces.")
    assignments = ", ".join(f"{column}=:{column}" for column in updates)
    try:
        row = db.execute(text(f"""
            UPDATE truck_stops SET {assignments}
            WHERE truck_stop_id=:truck_stop_id
            RETURNING truck_stop_id, name, description, address, city, province,
                      postal_code, latitude, longitude, contact_number,
                      total_parking_capacity, approval_status, is_active
        """), {**updates, "truck_stop_id": stop_id}).mappings().first()
        if not row:
            raise HTTPException(status_code=404, detail="Truck stop not found.")
        write_audit_log(db, user_id, "update", "truck_stop", stop_id, "Updated truck stop information.")
        db.commit()
        return dict(row)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Truck stop update conflicts with existing database records.")


def admin_delete_truck_stop(db: Session, stop_id: int, user_id: int):
    row = db.execute(text("""
        UPDATE truck_stops SET is_active=FALSE
        WHERE truck_stop_id=:id AND is_active=TRUE
        RETURNING truck_stop_id
    """), {"id": stop_id}).first()
    if not row:
        raise HTTPException(status_code=404, detail="Active truck stop not found.")
    write_audit_log(db, user_id, "deactivate", "truck_stop", stop_id, "Deactivated truck stop.")
    db.commit()
    return {"message": "Truck stop deactivated successfully."}


def admin_list_users(db: Session):
    rows = db.execute(text("""
        SELECT u.user_id, u.first_name, u.last_name, u.email, u.phone_number,
               u.is_active, u.email_verified, r.role_name AS role
        FROM users u
        LEFT JOIN user_roles ur ON ur.user_id=u.user_id
        LEFT JOIN roles r ON r.role_id=ur.role_id
        ORDER BY u.user_id DESC
    """)).mappings().all()
    return [dict(row) for row in rows]


def admin_update_user_status(db: Session, user_id: int, is_active: bool, admin_id: int):
    if user_id == admin_id and not is_active:
        raise HTTPException(status_code=400, detail="You cannot deactivate your own administrator account.")
    row = db.execute(text("""
        UPDATE users SET is_active=:is_active
        WHERE user_id=:user_id
        RETURNING user_id, first_name, last_name, email, is_active
    """), {"user_id": user_id, "is_active": is_active}).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="User not found.")
    write_audit_log(db, admin_id, "update_status", "user", user_id, f"Set user active status to {is_active}.")
    db.commit()
    return dict(row)


def admin_list_drivers(db: Session):
    rows = db.execute(text("""
        SELECT d.driver_id, d.user_id, d.company_id, d.licence_number,
               d.licence_code, d.professional_driving_permit, d.pdp_expiry_date,
               u.first_name, u.last_name, u.email, u.phone_number, u.is_active,
               c.company_name
        FROM drivers d
        JOIN users u ON u.user_id=d.user_id
        LEFT JOIN companies c ON c.company_id=d.company_id
        ORDER BY d.driver_id DESC
    """)).mappings().all()
    return [dict(row) for row in rows]


def admin_list_trucks(db: Session):
    rows = db.execute(text("""
        SELECT t.truck_id, t.driver_id, t.company_id, t.registration_number,
               t.make, t.model, t.year, t.truck_type, t.maximum_weight, t.is_active,
               u.first_name, u.last_name
        FROM trucks t
        JOIN drivers d ON d.driver_id=t.driver_id
        JOIN users u ON u.user_id=d.user_id
        ORDER BY t.truck_id DESC
    """)).mappings().all()
    return [dict(row) for row in rows]


def admin_list_companies(db: Session):
    rows = db.execute(text("""
        SELECT company_id, company_name, registration_number, email,
               phone_number, address, verification_status
        FROM companies ORDER BY company_id DESC
    """)).mappings().all()
    return [dict(row) for row in rows]


def create_company(db: Session, data, admin_id: int):
    try:
        row = db.execute(text("""
            INSERT INTO companies (
                company_name, registration_number, email, phone_number,
                address, verification_status
            )
            VALUES (
                :company_name, :registration_number, :email, :phone_number,
                :address, :verification_status
            )
            RETURNING company_id, company_name, registration_number, email,
                      phone_number, address, verification_status
        """), data.model_dump()).mappings().one()
        write_audit_log(db, admin_id, "create", "company", row["company_id"], "Created company record.")
        db.commit()
        return dict(row)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Company could not be created. Check its registration number.")


def update_company(db: Session, company_id: int, data, admin_id: int):
    updates = data.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No company changes were provided.")
    assignments = ", ".join(f"{key}=:{key}" for key in updates)
    try:
        row = db.execute(text(f"""
            UPDATE companies SET {assignments}
            WHERE company_id=:company_id
            RETURNING company_id, company_name, registration_number, email,
                      phone_number, address, verification_status
        """), {**updates, "company_id": company_id}).mappings().first()
        if not row:
            raise HTTPException(status_code=404, detail="Company not found.")
        write_audit_log(db, admin_id, "update", "company", company_id, "Updated company record.")
        db.commit()
        return dict(row)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Company update conflicts with an existing registration number.")


def admin_dashboard_summary(db: Session):
    queries = {
        "users": "SELECT COUNT(*) FROM users",
        "active_users": "SELECT COUNT(*) FROM users WHERE is_active=TRUE",
        "drivers": "SELECT COUNT(*) FROM drivers",
        "companies": "SELECT COUNT(*) FROM companies",
        "trucks": "SELECT COUNT(*) FROM trucks",
        "active_trucks": "SELECT COUNT(*) FROM trucks WHERE is_active=TRUE",
        "truck_stops": "SELECT COUNT(*) FROM truck_stops",
        "approved_truck_stops": "SELECT COUNT(*) FROM truck_stops WHERE approval_status='approved' AND is_active=TRUE",
        "parking_spaces": "SELECT COUNT(*) FROM parking_spaces",
        "active_bookings": "SELECT COUNT(*) FROM bookings WHERE booking_status IN ('pending','confirmed','checked_in')",
        "service_orders": "SELECT COUNT(*) FROM service_orders",
        "pending_payments": "SELECT COUNT(*) FROM payments WHERE payment_status='pending'"
    }
    summary = {}
    for key, query in queries.items():
        summary[key] = db.execute(text(query)).scalar_one()
    return summary


def list_audit_logs(db: Session, limit: int = 100, offset: int = 0):
    rows = db.execute(text("""
        SELECT al.audit_log_id, al.user_id, al.action, al.entity_type,
               al.entity_id, al.description, al.ip_address, al.created_at,
               u.first_name, u.last_name, u.email
        FROM audit_logs al
        LEFT JOIN users u ON u.user_id=al.user_id
        ORDER BY al.audit_log_id DESC
        LIMIT :limit OFFSET :offset
    """), {"limit": limit, "offset": offset}).mappings().all()
    return [dict(row) for row in rows]
