from backend.app.schemas.prioritization import (
    InternalCasePrioritizationRequest,
)
from backend.app.services.prioritization_service import CasePrioritizationService


def test_critical_final_priority():
    request = InternalCasePrioritizationRequest(
        legal_relevance=1.0,
        factual_clarity=1.0,
        urgency=1.0,
        public_interest=1.0,
        procedural_completeness=1.0,
        case_age_days=1825,
        days_since_last_hearing=180,
        hearing_count=0,
        predicted_remaining_days=365,
    )

    result = CasePrioritizationService().prioritize(request)

    assert result["merit_score"] == 1.0
    assert result["urgency_score"] == 1.0
    assert result["merit_decision"] == "HIGH_MERIT"
    assert result["urgency_priority"] == "CRITICAL"
    assert result["final_priority"] == "CRITICAL"


def test_low_final_priority():
    request = InternalCasePrioritizationRequest(
        legal_relevance=0.0,
        factual_clarity=0.0,
        urgency=0.0,
        public_interest=0.0,
        procedural_completeness=0.0,
        case_age_days=0,
        days_since_last_hearing=0,
        hearing_count=20,
        predicted_remaining_days=0,
    )

    result = CasePrioritizationService().prioritize(request)

    assert result["merit_score"] == 0.0
    assert result["urgency_score"] == 0.0
    assert result["merit_decision"] == "LOW_MERIT"
    assert result["urgency_priority"] == "LOW"
    assert result["final_priority"] == "LOW"


def test_merit_can_raise_final_priority():
    request = InternalCasePrioritizationRequest(
        legal_relevance=1.0,
        factual_clarity=1.0,
        urgency=1.0,
        public_interest=1.0,
        procedural_completeness=1.0,
        case_age_days=0,
        days_since_last_hearing=0,
        hearing_count=20,
        predicted_remaining_days=0,
    )

    result = CasePrioritizationService().prioritize(request)

    assert result["merit_decision"] == "HIGH_MERIT"
    assert result["urgency_priority"] == "MODERATE"
    assert result["final_priority"] == "HIGH"