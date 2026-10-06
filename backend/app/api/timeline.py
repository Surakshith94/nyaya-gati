from fastapi import APIRouter

from backend.app.schemas.timeline import (
    TimelinePredictionRequest,
    TimelinePredictionResponse,
)
from backend.app.services.timeline_service import (
    TimelinePredictionService,
)


router = APIRouter(
    prefix="/timeline",
    tags=["Timeline"],
)

timeline_service = TimelinePredictionService()


@router.post(
    "/predict",
    response_model=TimelinePredictionResponse,
)
def predict_timeline(
    request: TimelinePredictionRequest,
):
    return timeline_service.predict(
        case_type=request.case_type,
        case_category=request.case_category,
        case_nature=request.case_nature,
        case_age_days=request.case_age_days,
        hearing_count_so_far=request.hearing_count_so_far,
        days_since_last_hearing=request.days_since_last_hearing,
        has_hearings=request.has_hearings,
        snapshot_date=request.snapshot_date,
    )