from decimal import Decimal
from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.services.audit_service import write_audit_log


def _driver_id(db: Session, user_id: int) -> int:
    row = db.execute(text("SELECT driver_id FROM drivers WHERE user_id=:id"), {"id": user_id}).first()
    if not row:
        raise HTTPException(status_code=400, detail="Complete your driver profile before ordering services.")
    return row[0]


def create_service_order(db: Session, user_id: int, data):
    driver_id = _driver_id(db, user_id)
    stop = db.execute(text("""
        SELECT truck_stop_id FROM truck_stops
        WHERE truck_stop_id=:id AND approval_status='approved' AND is_active=TRUE
    """), {"id": data.truck_stop_id}).first()
    if not stop:
        raise HTTPException(status_code=404, detail="Approved truck stop not found.")

    if data.booking_id is not None:
        booking = db.execute(text("""
            SELECT booking_id FROM bookings
            WHERE booking_id=:booking_id AND driver_id=:driver_id AND truck_stop_id=:stop_id
              AND booking_status IN ('pending','confirmed','checked_in')
        """), {"booking_id": data.booking_id, "driver_id": driver_id, "stop_id": data.truck_stop_id}).first()
        if not booking:
            raise HTTPException(status_code=400, detail="The booking must belong to you and the selected truck stop.")

    service_ids = list({item.service_id for item in data.items})
    services = db.execute(text("""
        SELECT service_id, price FROM services
        WHERE truck_stop_id=:stop_id AND is_available=TRUE AND service_id = ANY(:service_ids)
    """), {"stop_id": data.truck_stop_id, "service_ids": service_ids}).mappings().all()
    price_by_id = {row["service_id"]: Decimal(row["price"]) for row in services}
    if len(price_by_id) != len(service_ids):
        raise HTTPException(status_code=400, detail="One or more services are unavailable or do not belong to this truck stop.")

    try:
        order = db.execute(text("""
            INSERT INTO service_orders (driver_id, truck_stop_id, booking_id, order_status)
            VALUES (:driver_id, :truck_stop_id, :booking_id, 'pending')
            RETURNING service_order_id, driver_id, truck_stop_id, booking_id, order_status
        """), {
            "driver_id": driver_id,
            "truck_stop_id": data.truck_stop_id,
            "booking_id": data.booking_id
        }).mappings().one()

        total = Decimal("0.00")
        for item in data.items:
            unit_price = price_by_id[item.service_id]
            subtotal = unit_price * item.quantity
            total += subtotal
            db.execute(text("""
                INSERT INTO service_order_items
                    (service_order_id, service_id, quantity, unit_price, subtotal)
                VALUES (:order_id, :service_id, :quantity, :unit_price, :subtotal)
            """), {
                "order_id": order["service_order_id"],
                "service_id": item.service_id,
                "quantity": item.quantity,
                "unit_price": unit_price,
                "subtotal": subtotal
            })

        write_audit_log(db, user_id, "create", "service_order", order["service_order_id"], "Created service order.")
        db.commit()
        return get_driver_service_order(db, user_id, order["service_order_id"])
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Service order could not be created due to a database constraint.")


def _order_details(db: Session, order_id: int):
    order = db.execute(text("""
        SELECT so.service_order_id, so.driver_id, so.truck_stop_id, so.booking_id,
               so.order_status, so.created_at, ts.name AS truck_stop_name
        FROM service_orders so
        JOIN truck_stops ts ON ts.truck_stop_id=so.truck_stop_id
        WHERE so.service_order_id=:id
    """), {"id": order_id}).mappings().first()
    if not order:
        return None
    items = db.execute(text("""
        SELECT soi.service_order_item_id, soi.service_id, s.service_name,
               soi.quantity, soi.unit_price, soi.subtotal
        FROM service_order_items soi
        JOIN services s ON s.service_id=soi.service_id
        WHERE soi.service_order_id=:id
        ORDER BY soi.service_order_item_id
    """), {"id": order_id}).mappings().all()
    result = dict(order)
    result["items"] = [dict(item) for item in items]
    result["total_amount"] = sum((Decimal(str(item["subtotal"])) for item in items), Decimal("0.00"))
    return result


def get_driver_service_orders(db: Session, user_id: int):
    driver_id = _driver_id(db, user_id)
    rows = db.execute(text("""
        SELECT service_order_id FROM service_orders
        WHERE driver_id=:driver_id ORDER BY service_order_id DESC
    """), {"driver_id": driver_id}).scalars().all()
    return [_order_details(db, order_id) for order_id in rows]


def get_driver_service_order(db: Session, user_id: int, order_id: int):
    driver_id = _driver_id(db, user_id)
    owner = db.execute(text("""
        SELECT 1 FROM service_orders WHERE service_order_id=:id AND driver_id=:driver_id
    """), {"id": order_id, "driver_id": driver_id}).first()
    if not owner:
        raise HTTPException(status_code=404, detail="Service order not found.")
    return _order_details(db, order_id)


def list_service_orders_admin(db: Session):
    rows = db.execute(text("""
        SELECT so.service_order_id, so.driver_id, so.truck_stop_id, so.booking_id,
               so.order_status, so.created_at, ts.name AS truck_stop_name,
               d.user_id, u.first_name, u.last_name
        FROM service_orders so
        JOIN truck_stops ts ON ts.truck_stop_id=so.truck_stop_id
        JOIN drivers d ON d.driver_id=so.driver_id
        JOIN users u ON u.user_id=d.user_id
        ORDER BY so.service_order_id DESC
    """)).mappings().all()
    return [dict(row) for row in rows]


def update_service_order_status(db: Session, order_id: int, new_status: str, user_id: int):
    row = db.execute(text("""
        UPDATE service_orders SET order_status=:status
        WHERE service_order_id=:id
        RETURNING service_order_id, driver_id, truck_stop_id, booking_id, order_status, created_at
    """), {"status": new_status, "id": order_id}).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Service order not found.")
    write_audit_log(db, user_id, "update_status", "service_order", order_id, f"Changed service order status to {new_status}.")
    db.commit()
    return dict(row)
