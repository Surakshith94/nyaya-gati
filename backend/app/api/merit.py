from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.auth.permissions import require_permission
from backend.app.db.session import get_db
from backend.app.models.user import User
from backend.app.schemas.merit import MeritScoreRequest, MeritScoreResponse
from backend.app.schemas.rbac import Permission
from backend.app.services.merit_service import MeritScoringService


router = APIRouter(prefix="/merit", tags=["Merit Scoring"])

merit_service = MeritScoringService()


@router.post("/score", response_model=MeritScoreResponse)
def calculate_merit_score(
    request: MeritScoreRequest,
    current_user: User = Depends(
        require_permission(Permission.SCORE_CASE)
    ),
):
    return merit_service.score(request)


@router.post("/cases/{case_id}/score")
def score_case(
    case_id: UUID,
    request: MeritScoreRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.SCORE_CASE)
    ),
):
    try:
        return merit_service.score_case(db, case_id, request)
    except ValueError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        )