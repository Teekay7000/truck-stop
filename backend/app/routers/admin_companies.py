from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.auth.dependencies import require_admin
from app.database import get_db
from app.schemas.platform import CompanyCreate, CompanyUpdate
from app.services.admin_service import admin_list_companies, create_company, update_company

router = APIRouter(prefix="/admin/companies", tags=["Admin - Companies"])


@router.get("")
def get_companies(admin=Depends(require_admin), db: Session = Depends(get_db)):
    return admin_list_companies(db)


@router.post("", status_code=status.HTTP_201_CREATED)
def add_company(data: CompanyCreate, admin=Depends(require_admin), db: Session = Depends(get_db)):
    return create_company(db, data, admin["user_id"])


@router.patch("/{company_id}")
def edit_company(company_id: int, data: CompanyUpdate, admin=Depends(require_admin), db: Session = Depends(get_db)):
    return update_company(db, company_id, data, admin["user_id"])
