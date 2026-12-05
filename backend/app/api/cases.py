import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.auth.case_access import (
    accessible_cases_query,
    require_accessible_case,
)
from backend.app.auth.permissions import require_permission
from backend.app.db.session import get_db
from backend.app.models.case import Case
from backend.app.models.user import User
from backend.app.schemas.case import CaseCreateRequest, CaseResponse, CaseUpdateRequest
from backend.app.schemas.rbac import Permission, UserRole, normalize_role
from backend.app.services.audit_log_service import AuditLogService
from backend.app.services.case_service import CaseService
from backend.app.schemas.case_history import CaseHistoryResponse

router = APIRouter(prefix="/cases", tags=["Cases"])

case_service = CaseService()
audit_log_service = AuditLogService()


@router.post("/", response_model=CaseResponse)
def create_case(
    request: CaseCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.CREATE_CASE)
    ),
):
    if request.litigant_id is not None:
        litigant = db.get(User, request.litigant_id)
        if litigant is None or normalize_role(litigant.role) != UserRole.LITIGANT:
            raise HTTPException(
                status_code=400,
                detail="Assigned user must have the LITIGANT role",
            )

    if request.lawyer_id is not None:
        lawyer = db.get(User, request.lawyer_id)
        if lawyer is None or normalize_role(lawyer.role) != UserRole.LAWYER:
            raise HTTPException(
                status_code=400,
                detail="Assigned user must have the LAWYER role",
            )

    case = case_service.create_case(
        db=db,
        case_number=request.case_number,
        title=request.title,
        case_type=request.case_type,
        category=request.category,
        description=request.description,
        filing_date=request.filing_date,
        status=request.status,
        litigant_id=request.litigant_id,
        lawyer_id=request.lawyer_id,
    )
    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="CREATE",
        entity_type="CASE",
        entity_id=str(case.id),
        details=f"Case {case.case_number} created",
    )

    return case

@router.get(
    "/{case_id}",
    response_model=CaseResponse,
)
def get_case(
    case_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_CASES)
    ),
):
    return require_accessible_case(db, case_id, current_user)

@router.get(
    "/",
    response_model=list[CaseResponse],
)
def list_cases(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_CASES)
    ),
):
    return (
        accessible_cases_query(db, current_user)
        .order_by(Case.created_at.desc())
        .all()
    )


@router.put(
    "/{case_id}",
    response_model=CaseResponse,
)
def update_case(
    case_id: uuid.UUID,
    request: CaseUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.UPDATE_CASE)
    ),
):
    case = require_accessible_case(db, case_id, current_user)

    if request.litigant_id is not None:
        litigant = db.get(User, request.litigant_id)
        if litigant is None or normalize_role(litigant.role) != UserRole.LITIGANT:
            raise HTTPException(
                status_code=400,
                detail="Assigned user must have the LITIGANT role",
            )

    if request.lawyer_id is not None:
        lawyer = db.get(User, request.lawyer_id)
        if lawyer is None or normalize_role(lawyer.role) != UserRole.LAWYER:
            raise HTTPException(
                status_code=400,
                detail="Assigned user must have the LAWYER role",
            )

    updated_case = case_service.update_case(
        db=db,
        case=case,
        title=request.title,
        case_type=request.case_type,
        category=request.category,
        description=request.description,
        filing_date=request.filing_date,
        status=request.status,
        litigant_id=request.litigant_id,
        lawyer_id=request.lawyer_id,
    )

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="UPDATE",
        entity_type="CASE",
        entity_id=str(updated_case.id),
        details=f"Case {updated_case.case_number} updated",
    )

    return updated_case

@router.get(
    "/{case_id}/history",
    response_model=CaseHistoryResponse,
)
def get_case_history(
    case_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_CASES)
    ),
):
    require_accessible_case(db, case_id, current_user)
    result = case_service.get_case_history(
        db=db,
        case_id=case_id,
    )

    if result is None:
        raise HTTPException(status_code=404, detail="Case not found")

    case, hearings = result

    return CaseHistoryResponse(
        case_id=case.id,
        case_number=case.case_number,
        case_title=case.title,
        case_type=case.case_type,
        hearings=[
            {
                "hearing_id": hearing.id,
                "hearing_date": hearing.hearing_date,
                "hearing_type": hearing.hearing_type,
                "status": hearing.status,
                "outcome": hearing.outcome,
                "notes": hearing.notes,
            }
            for hearing in hearings
        ],
    )