from datetime import date
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.app.models.case import Case
from backend.app.models.hearing import Hearing
from backend.app.models.courtroom import Courtroom
from backend.app.models.user import User
from backend.app.models.timeline_prediction import TimelinePrediction
from backend.app.schemas.litigant_dashboard import (
    LitigantCaseSummary,
    LitigantDashboardOverview,
    LitigantDashboardResponse,
    LitigantHearingSummary,
)


class LitigantDashboardService:

    def get_dashboard(
        self,
        db: Session,
        litigant_id: UUID,
    ) -> LitigantDashboardResponse:

        cases = db.scalars(
            select(Case)
            .where(Case.litigant_id == litigant_id)
            .order_by(Case.created_at.desc())
        ).all()

        case_ids = [case.id for case in cases]

        hearings = []
        if case_ids:
            hearings = db.scalars(
                select(Hearing)
                .where(
                    Hearing.case_id.in_(case_ids),
                    Hearing.hearing_date >= date.today(),
                    Hearing.status.notin_(["CANCELLED", "COMPLETED"]),
                )
                .order_by(
                    Hearing.hearing_date.asc(),
                    Hearing.scheduled_start.asc(),
                )
            ).all()

        case_summaries = []

        for case in cases:
            timeline = db.scalars(
                select(TimelinePrediction)
                .where(TimelinePrediction.case_id == case.id)
                .order_by(TimelinePrediction.created_at.desc())
            ).first()

            assigned_lawyer_username = None
            if case.lawyer_id:
                lawyer = db.get(User, case.lawyer_id)
                if lawyer:
                    assigned_lawyer_username = lawyer.username

            case_summaries.append(
                LitigantCaseSummary(
                    id=case.id,
                    case_number=case.case_number,
                    title=case.title,
                    case_type=case.case_type,
                    category=case.category,
                    description=case.description,
                    status=case.status,
                    filing_date=case.filing_date,
                    updated_at=case.updated_at,
                    assigned_lawyer_username=assigned_lawyer_username,
                    predicted_remaining_duration_days=(
                        timeline.predicted_remaining_duration_days
                        if timeline
                        else None
                    ),
                    estimated_disposal_date=(
                        timeline.estimated_disposal_date
                        if timeline
                        else None
                    ),
                    confidence_interval_lower_days=(
                        timeline.confidence_interval_lower_days
                        if timeline
                        else None
                    ),
                    confidence_interval_upper_days=(
                        timeline.confidence_interval_upper_days
                        if timeline
                        else None
                    ),
                    confidence_level=(
                        timeline.confidence_level
                        if timeline
                        else None
                    ),
                )
            )

        hearing_summaries = []

        for hearing in hearings:
            case = db.get(Case, hearing.case_id)

            courtroom_name = None
            if hearing.courtroom_id:
                courtroom = db.get(Courtroom, hearing.courtroom_id)
                if courtroom:
                    courtroom_name = courtroom.name

            judge_username = None
            if hearing.judge_id:
                judge = db.get(User, hearing.judge_id)
                if judge:
                    judge_username = judge.username

            hearing_summaries.append(
                LitigantHearingSummary(
                    id=hearing.id,
                    case_id=hearing.case_id,
                    case_number=case.case_number if case else "",
                    hearing_date=hearing.hearing_date,
                    scheduled_start=hearing.scheduled_start,
                    duration_minutes=hearing.duration_minutes,
                    hearing_type=hearing.hearing_type,
                    status=hearing.status,
                    courtroom_name=courtroom_name,
                    judge_username=judge_username,
                )
            )

        return LitigantDashboardResponse(
            overview=LitigantDashboardOverview(
                total_cases=len(cases),
                upcoming_hearings=len(hearing_summaries),
            ),
            cases=case_summaries,
            upcoming_hearings=hearing_summaries,
        )