from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from backend.app.auth.permissions import require_permission
from backend.app.db.session import get_db
from backend.app.models.case import Case
from backend.app.models.user import User
from backend.app.schemas.frivolous_case import (
    FrivolousCaseAssessmentResponse,
)
from backend.app.schemas.rbac import Permission
from backend.app.services.audit_log_service import AuditLogService
from backend.app.services.frivolous_case_service import (
    FrivolousCaseDetectionService,
)
from backend.app.services.legal_bert_service import LegalBertService


router = APIRouter(
    prefix="/frivolous",
    tags=["Frivolous Case Detection"],
)

frivolous_case_service = FrivolousCaseDetectionService()
legal_bert_service = LegalBertService()
audit_log_service = AuditLogService()


@router.get(
    "/cases/{case_id}/assessment",
    response_model=FrivolousCaseAssessmentResponse,
)
def assess_case(
    case_id: UUID,
    model: str = Query(default="xgboost_leakage_safe"),
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_CASES)
    ),
):
    case = db.get(Case, case_id)

    if case is None:
        raise HTTPException(
            status_code=404,
            detail="Case not found",
        )

    case_text_parts = [
        case.title or "",
        case.description or "",
        case.category or "",
        case.case_type or "",
    ]

    case_text = " ".join(
        part.strip()
        for part in case_text_parts
        if part and part.strip()
    )

    if not case_text:
        raise HTTPException(
            status_code=400,
            detail="Case does not contain sufficient text for assessment",
        )

    try:
        if model == "legal_bert":
            result = legal_bert_service.predict(case_text)
        else:
            result = frivolous_case_service.predict(
                case_text,
                model_name=model,
            )

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="FRIVOLOUS_CASE_ASSESSMENT",
        entity_type="CASE",
        entity_id=case_id,
        details=(
            "Frivolous/abusive case assessment generated "
            f"using model={result['model']} "
            f"with classification={result['classification']} "
            f"and probability={result['frivolous_probability']}"
        ),
    )

    return {
        "case_id": case_id,
        "frivolous_probability": result["frivolous_probability"],
        "classification": result["classification"],
        "review_required": result["review_required"],
        "human_oversight_required": result[
            "human_oversight_required"
        ],
        "explanation": result["explanation"],
        "model": result["model"],
    }