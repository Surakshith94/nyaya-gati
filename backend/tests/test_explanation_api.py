from fastapi.testclient import TestClient

from backend.app.main import app


client = TestClient(app)


def test_explanation_api():
    response = client.post(
        "/explanation/score",
        json={
            "merit_request": {
                "legal_relevance": 1.0,
                "factual_clarity": 0.8,
                "urgency": 0.6,
                "public_interest": 0.4,
                "procedural_completeness": 0.2,
            },
            "urgency_request": {
                "merit_score": 0.0,
                "case_age_days": 1000,
                "days_since_last_hearing": 90,
                "hearing_count": 5,
                "predicted_remaining_days": 200,
            },
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["merit_score"] == 0.67
    assert 0.0 <= data["urgency_score"] <= 1.0
    assert data["final_priority"] in {
        "LOW",
        "MODERATE",
        "HIGH",
        "CRITICAL",
    }

    assert len(data["factors"]) == 5
    assert "summary" in data


def test_explanation_api_invalid_merit():
    response = client.post(
        "/explanation/score",
        json={
            "merit_request": {
                "legal_relevance": 1.5,
                "factual_clarity": 0.8,
                "urgency": 0.6,
                "public_interest": 0.4,
                "procedural_completeness": 0.2,
            },
            "urgency_request": {
                "merit_score": 0.0,
                "case_age_days": 100,
                "days_since_last_hearing": 30,
                "hearing_count": 5,
                "predicted_remaining_days": 100,
            },
        },
    )

    assert response.status_code == 422


def test_explanation_api_missing_request():
    response = client.post(
        "/explanation/score",
        json={
            "merit_request": {
                "legal_relevance": 0.5,
                "factual_clarity": 0.5,
                "urgency": 0.5,
                "public_interest": 0.5,
                "procedural_completeness": 0.5,
            },
        },
    )

    assert response.status_code == 422