from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.auth.dependencies import require_admin
from app.database import get_db
from app.services.admin_service import admin_dashboard_summary, list_audit_logs

router = APIRouter(prefix="/admin", tags=["Admin - Dashboard and Audit"])


@router.get("/dashboard/summary")
def dashboard_summary(admin=Depends(require_admin), db: Session = Depends(get_db)):
    return admin_dashboard_summary(db)


@router.get("/audit-logs")
def audit_logs(
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    admin=Depends(require_admin),
    db: Session = Depends(get_db)
):
    return list_audit_logs(db, limit, offset)
