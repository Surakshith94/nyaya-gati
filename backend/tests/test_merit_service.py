from backend.app.schemas.merit import MeritScoreRequest
from backend.app.services.merit_service import MeritScoringService


def test_high_merit_score():
    request = MeritScoreRequest(
        legal_relevance=1.0,
        factual_clarity=1.0,
        urgency=1.0,
        public_interest=1.0,
        procedural_completeness=1.0,
    )

    result = MeritScoringService().score(request)

    assert result["merit_score"] == 1.0
    assert result["decision"] == "HIGH_MERIT"


def test_moderate_merit_score():
    request = MeritScoreRequest(
        legal_relevance=0.6,
        factual_clarity=0.6,
        urgency=0.6,
        public_interest=0.6,
        procedural_completeness=0.6,
    )

    result = MeritScoringService().score(request)

    assert result["merit_score"] == 0.6
    assert result["decision"] == "MODERATE_MERIT"


def test_low_merit_score():
    request = MeritScoreRequest(
        legal_relevance=0.2,
        factual_clarity=0.2,
        urgency=0.2,
        public_interest=0.2,
        procedural_completeness=0.2,
    )

    result = MeritScoringService().score(request)

    assert result["merit_score"] == 0.2
    assert result["decision"] == "LOW_MERIT"


def test_weighted_merit_score():
    request = MeritScoreRequest(
        legal_relevance=1.0,
        factual_clarity=0.5,
        urgency=0.0,
        public_interest=0.0,
        procedural_completeness=0.0,
    )

    result = MeritScoringService().score(request)

    assert result["merit_score"] == 0.4
    assert result["decision"] == "LOW_MERIT"