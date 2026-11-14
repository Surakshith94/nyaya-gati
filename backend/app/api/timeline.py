import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.auth.permissions import require_permission
from backend.app.db.dependencies import get_db
from backend.app.models.case import Case
from backend.app.models.timeline_prediction import TimelinePrediction
from backend.app.models.user import User
from backend.app.schemas.rbac import Permission
from backend.app.schemas.timeline import (
    TimelinePredictionDetailResponse,
    TimelinePredictionHistoryItem,
    TimelinePredictionHistoryResponse,
    TimelinePredictionRequest,
    TimelinePredictionResponse,
)
from backend.app.services.audit_log_service import AuditLogService
from backend.app.services.timeline_service import TimelinePredictionService


router = APIRouter(
    prefix="/timeline",
    tags=["Timeline"],
)

timeline_service = TimelinePredictionService()
audit_log_service = AuditLogService()


@router.post(
    "/predict",
    response_model=TimelinePredictionResponse,
)
def predict_timeline(
    request: TimelinePredictionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_TIMELINE)
    ),
):
    case = db.get(Case, request.case_id)

    if case is None:
        raise HTTPException(
            status_code=404,
            detail="Case not found",
        )

    prediction = timeline_service.predict(
        case_type=request.case_type,
        case_category=request.case_category,
        case_nature=request.case_nature,
        case_age_days=request.case_age_days,
        hearing_count_so_far=request.hearing_count_so_far,
        days_since_last_hearing=request.days_since_last_hearing,
        has_hearings=request.has_hearings,
        snapshot_date=request.snapshot_date,
    )

    timeline_prediction = TimelinePrediction(
        case_id=request.case_id,
        snapshot_date=request.snapshot_date,
        predicted_total_duration_days=prediction[
            "predicted_total_duration_days"
        ],
        predicted_remaining_duration_days=prediction[
            "predicted_remaining_duration_days"
        ],
        estimated_disposal_date=prediction[
            "estimated_disposal_date"
        ],
        confidence_interval_lower_days=prediction[
            "confidence_interval_lower_days"
        ],
        confidence_interval_upper_days=prediction[
            "confidence_interval_upper_days"
        ],
        confidence_level=prediction[
            "confidence_level"
        ],
        estimated_disposal_date_lower=prediction[
            "estimated_disposal_date_lower"
        ],
        estimated_disposal_date_upper=prediction[
            "estimated_disposal_date_upper"
        ],
        model_name="ncltm_timeline_gb_absolute_error",
        model_version="1.0",
    )

    db.add(timeline_prediction)
    db.commit()
    db.refresh(timeline_prediction)

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="PREDICT",
        entity_type="TIMELINE",
        entity_id=str(timeline_prediction.id),
        details=(
            f"Timeline prediction generated for case "
            f"{request.case_id}"
        ),
    )

    return prediction


@router.get(
    "/cases/{case_id}/history",
    response_model=TimelinePredictionHistoryResponse,
)
def get_timeline_history(
    case_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_TIMELINE)
    ),
):
    case = db.get(Case, case_id)

    if case is None:
        raise HTTPException(
            status_code=404,
            detail="Case not found",
        )

    predictions = (
        db.query(TimelinePrediction)
        .filter(TimelinePrediction.case_id == case_id)
        .order_by(
            TimelinePrediction.snapshot_date.asc(),
            TimelinePrediction.created_at.asc(),
        )
        .all()
    )

    history_items = []

    for prediction in predictions:
        timeline_summary = timeline_service.build_summary(
            remaining_duration=(
                prediction.predicted_remaining_duration_days
            ),
            estimated_disposal_date=(
                prediction.estimated_disposal_date
            ),
            confidence_level=prediction.confidence_level,
            estimated_disposal_date_lower=(
                prediction.estimated_disposal_date_lower
            ),
            estimated_disposal_date_upper=(
                prediction.estimated_disposal_date_upper
            ),
        )

        history_items.append(
            TimelinePredictionHistoryItem(
                id=prediction.id,
                snapshot_date=prediction.snapshot_date,
                predicted_total_duration_days=(
                    prediction.predicted_total_duration_days
                ),
                predicted_remaining_duration_days=(
                    prediction.predicted_remaining_duration_days
                ),
                estimated_disposal_date=(
                    prediction.estimated_disposal_date
                ),
                confidence_interval_lower_days=(
                    prediction.confidence_interval_lower_days
                ),
                confidence_interval_upper_days=(
                    prediction.confidence_interval_upper_days
                ),
                confidence_level=prediction.confidence_level,
                estimated_disposal_date_lower=(
                    prediction.estimated_disposal_date_lower
                ),
                estimated_disposal_date_upper=(
                    prediction.estimated_disposal_date_upper
                ),
                timeline_summary=timeline_summary,
                model_name=prediction.model_name,
                model_version=prediction.model_version,
                created_at=prediction.created_at,
            )
        )

    return TimelinePredictionHistoryResponse(
        case_id=case_id,
        predictions=history_items,
    )


@router.get(
    "/predictions/{prediction_id}",
    response_model=TimelinePredictionDetailResponse,
)
def get_timeline_prediction(
    prediction_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_TIMELINE)
    ),
):
    prediction = db.get(
        TimelinePrediction,
        prediction_id,
    )

    if prediction is None:
        raise HTTPException(
            status_code=404,
            detail="Timeline prediction not found",
        )

    timeline_summary = timeline_service.build_summary(
        remaining_duration=(
            prediction.predicted_remaining_duration_days
        ),
        estimated_disposal_date=(
            prediction.estimated_disposal_date
        ),
        confidence_level=prediction.confidence_level,
        estimated_disposal_date_lower=(
            prediction.estimated_disposal_date_lower
        ),
        estimated_disposal_date_upper=(
            prediction.estimated_disposal_date_upper
        ),
    )

    return TimelinePredictionDetailResponse(
        id=prediction.id,
        case_id=prediction.case_id,
        snapshot_date=prediction.snapshot_date,
        predicted_total_duration_days=(
            prediction.predicted_total_duration_days
        ),
        predicted_remaining_duration_days=(
            prediction.predicted_remaining_duration_days
        ),
        estimated_disposal_date=(
            prediction.estimated_disposal_date
        ),
        confidence_interval_lower_days=(
            prediction.confidence_interval_lower_days
        ),
        confidence_interval_upper_days=(
            prediction.confidence_interval_upper_days
        ),
        confidence_level=prediction.confidence_level,
        estimated_disposal_date_lower=(
            prediction.estimated_disposal_date_lower
        ),
        estimated_disposal_date_upper=(
            prediction.estimated_disposal_date_upper
        ),
        timeline_summary=timeline_summary,
        model_name=prediction.model_name,
        model_version=prediction.model_version,
        created_at=prediction.created_at,
    )