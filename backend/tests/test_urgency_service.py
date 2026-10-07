from backend.app.schemas.urgency import UrgencyScoreRequest
from backend.app.services.urgency_service import UrgencyScoringService


def test_low_urgency():
    request = UrgencyScoreRequest(
        merit_score=0.0,
        case_age_days=0,
        days_since_last_hearing=0,
        hearing_count=20,
        predicted_remaining_days=0,
    )

    result = UrgencyScoringService().score(request)

    assert result["urgency_score"] == 0.0
    assert result["priority"] == "LOW"


def test_critical_urgency():
    request = UrgencyScoreRequest(
        merit_score=1.0,
        case_age_days=1825,
        days_since_last_hearing=180,
        hearing_count=0,
        predicted_remaining_days=365,
    )

    result = UrgencyScoringService().score(request)

    assert result["urgency_score"] == 1.0
    assert result["priority"] == "CRITICAL"


def test_urgency_score_is_bounded():
    request = UrgencyScoreRequest(
        merit_score=1.0,
        case_age_days=5000,
        days_since_last_hearing=500,
        hearing_count=0,
        predicted_remaining_days=1000,
    )

    result = UrgencyScoringService().score(request)

    assert 0.0 <= result["urgency_score"] <= 1.0


def test_hearing_count_reduces_frequency_component():
    low_hearing_request = UrgencyScoreRequest(
        merit_score=0.5,
        case_age_days=500,
        days_since_last_hearing=100,
        hearing_count=0,
        predicted_remaining_days=200,
    )

    high_hearing_request = low_hearing_request.model_copy(
        update={"hearing_count": 20}
    )

    service = UrgencyScoringService()

    low_hearing_result = service.score(low_hearing_request)
    high_hearing_result = service.score(high_hearing_request)

    assert (
        low_hearing_result["urgency_score"]
        > high_hearing_result["urgency_score"]
    )