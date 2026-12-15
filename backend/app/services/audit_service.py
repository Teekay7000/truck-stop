from sqlalchemy import text
from sqlalchemy.orm import Session


def write_audit_log(
    db: Session,
    user_id: int | None,
    action: str,
    entity_type: str,
    entity_id: int | None,
    description: str,
    ip_address: str | None = None
) -> None:
    db.execute(
        text("""
            INSERT INTO audit_logs (
                user_id, action, entity_type, entity_id, description, ip_address
            )
            VALUES (
                :user_id, :action, :entity_type, :entity_id, :description, :ip_address
            )
        """),
        {
            "user_id": user_id,
            "action": action,
            "entity_type": entity_type,
            "entity_id": entity_id,
            "description": description,
            "ip_address": ip_address
        }
    )
