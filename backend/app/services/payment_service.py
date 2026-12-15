from decimal import Decimal
from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.services.audit_service import write_audit_log


def _driver_id(db: Session, user_id: int) -> int:
    row = db.execute(text("SELECT driver_id FROM drivers WHERE user_id=:id"), {"id": user_id}).first()
    if not row:
        raise HTTPException(status_code=400, detail="Complete your driver profile first.")
    return row[0]


def create_payment_record(db: Session, user_id: int, data):
    driver_id = _driver_id(db, user_id)
    if (data.booking_id is None) == (data.service_order_id is None):
        raise HTTPException(status_code=422, detail="Provide exactly one booking_id or service_order_id.")

    if data.booking_id is not None:
        target = db.execute(text("""
            SELECT total_amount AS amount
            FROM bookings WHERE booking_id=:id AND driver_id=:driver_id
        """), {"id": data.booking_id, "driver_id": driver_id}).mappings().first()
    else:
        target = db.execute(text("""
            SELECT COALESCE(SUM(soi.subtotal), 0) AS amount
            FROM service_orders so
            LEFT JOIN service_order_items soi ON soi.service_order_id=so.service_order_id
            WHERE so.service_order_id=:id AND so.driver_id=:driver_id
            GROUP BY so.service_order_id
        """), {"id": data.service_order_id, "driver_id": driver_id}).mappings().first()

    if not target:
        raise HTTPException(status_code=404, detail="Booking or service order not found.")
    amount = Decimal(str(target["amount"]))
    if amount <= 0:
        raise HTTPException(status_code=400, detail="A positive payable amount must be assigned before a payment record can be created.")

    try:
        row = db.execute(text("""
            INSERT INTO payments (
                booking_id, service_order_id, amount, payment_method, payment_status
            )
            VALUES (:booking_id, :service_order_id, :amount, :payment_method, 'pending')
            RETURNING payment_id, booking_id, service_order_id, amount,
                      payment_reference, payment_method, payment_status
        """), {
            "booking_id": data.booking_id,
            "service_order_id": data.service_order_id,
            "amount": amount,
            "payment_method": data.payment_method
        }).mappings().one()
        write_audit_log(db, user_id, "create", "payment", row["payment_id"], "Created pending payment record.")
        db.commit()
        return dict(row)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Payment record could not be created due to a database constraint.")

def list_driver_payments(db: Session, user_id: int):
    driver_id = _driver_id(db, user_id)
    rows = db.execute(text("""
        SELECT p.payment_id, p.booking_id, p.service_order_id, p.amount,
               p.payment_reference, p.payment_method, p.payment_status
        FROM payments p
        LEFT JOIN bookings b ON b.booking_id=p.booking_id
        LEFT JOIN service_orders so ON so.service_order_id=p.service_order_id
        WHERE b.driver_id=:driver_id OR so.driver_id=:driver_id
        ORDER BY p.payment_id DESC
    """), {"driver_id": driver_id}).mappings().all()
    return [dict(row) for row in rows]


def list_payments_admin(db: Session):
    rows = db.execute(text("""
        SELECT p.payment_id, p.booking_id, p.service_order_id, p.amount,
               p.payment_reference, p.payment_method, p.payment_status
        FROM payments p ORDER BY p.payment_id DESC
    """)).mappings().all()
    return [dict(row) for row in rows]


def update_payment_status(db: Session, payment_id: int, status_value: str, reference: str | None, user_id: int):
    row = db.execute(text("""
        UPDATE payments
        SET payment_status=:payment_status,
            payment_reference=COALESCE(:payment_reference, payment_reference)
        WHERE payment_id=:payment_id
        RETURNING payment_id, booking_id, service_order_id, amount,
                  payment_reference, payment_method, payment_status
    """), {
        "payment_id": payment_id,
        "payment_status": status_value,
        "payment_reference": reference
    }).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Payment not found.")
    write_audit_log(db, user_id, "update_status", "payment", payment_id, f"Changed payment status to {status_value}.")
    db.commit()
    return dict(row)
