from fastapi.testclient import TestClient

from backend.app.main import app


client = TestClient(app)


def test_merit_score_api_high():
    response = client.post(
        "/merit/score",
        json={
            "legal_relevance": 1.0,
            "factual_clarity": 1.0,
            "urgency": 1.0,
            "public_interest": 1.0,
            "procedural_completeness": 1.0,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["merit_score"] == 1.0
    assert data["decision"] == "HIGH_MERIT"


def test_merit_score_api_invalid_value():
    response = client.post(
        "/merit/score",
        json={
            "legal_relevance": 1.5,
            "factual_clarity": 0.5,
            "urgency": 0.5,
            "public_interest": 0.5,
            "procedural_completeness": 0.5,
        },
    )

    assert response.status_code == 422


def test_merit_score_api_missing_field():
    response = client.post(
        "/merit/score",
        json={
            "legal_relevance": 0.5,
            "factual_clarity": 0.5,
            "urgency": 0.5,
            "public_interest": 0.5,
        },
    )

    assert response.status_code == 422