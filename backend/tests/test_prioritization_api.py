from fastapi.testclient import TestClient

from backend.app.main import app


client = TestClient(app)


def test_prioritization_api():
    response = client.post(
        "/prioritization/score",
        json={
            "legal_relevance": 1.0,
            "factual_clarity": 1.0,
            "urgency": 1.0,
            "public_interest": 1.0,
            "procedural_completeness": 1.0,
            "case_age_days": 1000,
            "days_since_last_hearing": 90,
            "hearing_count": 5,
            "predicted_remaining_days": 200,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert "merit_score" in data
    assert "urgency_score" in data
    assert "merit_decision" in data
    assert "urgency_priority" in data
    assert "final_priority" in data

    assert 0.0 <= data["merit_score"] <= 1.0
    assert 0.0 <= data["urgency_score"] <= 1.0


def test_prioritization_api_invalid_merit():
    response = client.post(
        "/prioritization/score",
        json={
            "legal_relevance": 1.5,
            "factual_clarity": 0.5,
            "urgency": 0.5,
            "public_interest": 0.5,
            "procedural_completeness": 0.5,
            "case_age_days": 100,
            "days_since_last_hearing": 30,
            "hearing_count": 5,
            "predicted_remaining_days": 100,
        },
    )

    assert response.status_code == 422


def test_prioritization_api_missing_field():
    response = client.post(
        "/prioritization/score",
        json={
            "legal_relevance": 0.5,
            "factual_clarity": 0.5,
            "urgency": 0.5,
            "public_interest": 0.5,
            "case_age_days": 100,
            "days_since_last_hearing": 30,
            "hearing_count": 5,
            "predicted_remaining_days": 100,
        },
    )

    assert response.status_code == 422