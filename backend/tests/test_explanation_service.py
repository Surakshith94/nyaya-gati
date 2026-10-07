from backend.app.schemas.merit import MeritScoreRequest
from backend.app.schemas.urgency import UrgencyScoreRequest
from backend.app.services.explanation_service import ExplanationService


def test_explanation_contains_merit_factors():
    merit_request = MeritScoreRequest(
        legal_relevance=1.0,
        factual_clarity=0.8,
        urgency=0.6,
        public_interest=0.4,
        procedural_completeness=0.2,
    )

    urgency_request = UrgencyScoreRequest(
        merit_score=0.0,
        case_age_days=1000,
        days_since_last_hearing=90,
        hearing_count=5,
        predicted_remaining_days=200,
    )

    result = ExplanationService().explain(
        merit_request,
        urgency_request,
    )

    assert len(result["factors"]) == 5
    assert result["merit_score"] == 0.67
    assert 0.0 <= result["urgency_score"] <= 1.0
    assert result["final_priority"] in {
        "LOW",
        "MODERATE",
        "HIGH",
        "CRITICAL",
    }


def test_explanation_factor_contributions():
    merit_request = MeritScoreRequest(
        legal_relevance=1.0,
        factual_clarity=1.0,
        urgency=1.0,
        public_interest=1.0,
        procedural_completeness=1.0,
    )

    urgency_request = UrgencyScoreRequest(
        merit_score=0.0,
        case_age_days=0,
        days_since_last_hearing=0,
        hearing_count=20,
        predicted_remaining_days=0,
    )

    result = ExplanationService().explain(
        merit_request,
        urgency_request,
    )

    contributions = {
        factor.feature: factor.contribution
        for factor in result["factors"]
    }

    assert contributions["legal_relevance"] == 0.30
    assert contributions["factual_clarity"] == 0.20
    assert contributions["urgency"] == 0.20
    assert contributions["public_interest"] == 0.15
    assert contributions["procedural_completeness"] == 0.15


def test_explanation_summary_contains_priority():
    merit_request = MeritScoreRequest(
        legal_relevance=0.0,
        factual_clarity=0.0,
        urgency=0.0,
        public_interest=0.0,
        procedural_completeness=0.0,
    )

    urgency_request = UrgencyScoreRequest(
        merit_score=0.0,
        case_age_days=0,
        days_since_last_hearing=0,
        hearing_count=20,
        predicted_remaining_days=0,
    )

    result = ExplanationService().explain(
        merit_request,
        urgency_request,
    )

    assert "Final priority is LOW" in result["summary"]