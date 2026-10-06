from datetime import date

from backend.app.services.timeline_service import (
    TimelinePredictionService,
)


def test_timeline_prediction_service():
    service = TimelinePredictionService()

    result = service.predict(
        case_type="Company Petition IB (IBC)",
        case_category="IBC",
        case_nature="Main",
        case_age_days=60,
        hearing_count_so_far=2,
        days_since_last_hearing=5,
        has_hearings=1,
        snapshot_date=date(2025, 1, 1),
    )

    assert "predicted_total_duration_days" in result
    assert "predicted_remaining_duration_days" in result
    assert "estimated_disposal_date" in result

    assert result["predicted_total_duration_days"] >= 0
    assert result["predicted_remaining_duration_days"] >= 0