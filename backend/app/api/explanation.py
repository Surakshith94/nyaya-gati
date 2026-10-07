from fastapi import APIRouter

from backend.app.schemas.explanation import CaseExplanationResponse
from backend.app.schemas.merit import MeritScoreRequest
from backend.app.schemas.urgency import UrgencyScoreRequest
from backend.app.services.explanation_service import ExplanationService


router = APIRouter(
    prefix="/explanation",
    tags=["Explainable AI"],
)

explanation_service = ExplanationService()


@router.post(
    "/score",
    response_model=CaseExplanationResponse,
)
def explain_case(
    merit_request: MeritScoreRequest,
    urgency_request: UrgencyScoreRequest,
):
    return explanation_service.explain(
        merit_request,
        urgency_request,
    )