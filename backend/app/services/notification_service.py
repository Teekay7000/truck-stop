from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.services.audit_service import write_audit_log


def list_user_notifications(db: Session, user_id: int):
    rows = db.execute(text("""
        SELECT notification_id, user_id, title, message, type, is_read
        FROM notifications WHERE user_id=:user_id
        ORDER BY notification_id DESC
    """), {"user_id": user_id}).mappings().all()
    return [dict(row) for row in rows]


def mark_notification_read(db: Session, user_id: int, notification_id: int, is_read: bool):
    row = db.execute(text("""
        UPDATE notifications SET is_read=:is_read
        WHERE notification_id=:notification_id AND user_id=:user_id
        RETURNING notification_id, user_id, title, message, type, is_read
    """), {
        "notification_id": notification_id,
        "user_id": user_id,
        "is_read": is_read
    }).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Notification not found.")
    db.commit()
    return dict(row)


def list_notifications_admin(db: Session):
    rows = db.execute(text("""
        SELECT n.notification_id, n.user_id, n.title, n.message, n.type, n.is_read,
               u.first_name, u.last_name, u.email
        FROM notifications n
        JOIN users u ON u.user_id=n.user_id
        ORDER BY n.notification_id DESC
    """)).mappings().all()
    return [dict(row) for row in rows]


def create_notification(db: Session, data, admin_user_id: int):
    if not db.execute(text("SELECT 1 FROM users WHERE user_id=:id AND is_active=TRUE"), {"id": data.user_id}).first():
        raise HTTPException(status_code=404, detail="Active user not found.")
    row = db.execute(text("""
        INSERT INTO notifications (user_id, title, message, type, is_read)
        VALUES (:user_id, :title, :message, :type, FALSE)
        RETURNING notification_id, user_id, title, message, type, is_read
    """), data.model_dump()).mappings().one()
    write_audit_log(db, admin_user_id, "create", "notification", row["notification_id"], "Created user notification.")
    db.commit()
    return dict(row)
