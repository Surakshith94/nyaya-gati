from fastapi.testclient import TestClient

from backend.app.main import app


client = TestClient(app)


def test_urgency_score_api():
    response = client.post(
        "/urgency/score",
        json={
            "merit_score": 0.8,
            "case_age_days": 1000,
            "days_since_last_hearing": 90,
            "hearing_count": 5,
            "predicted_remaining_days": 200,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert "urgency_score" in data
    assert "priority" in data
    assert 0.0 <= data["urgency_score"] <= 1.0


def test_urgency_score_api_invalid_value():
    response = client.post(
        "/urgency/score",
        json={
            "merit_score": 1.5,
            "case_age_days": 100,
            "days_since_last_hearing": 30,
            "hearing_count": 5,
            "predicted_remaining_days": 100,
        },
    )

    assert response.status_code == 422


def test_urgency_score_api_missing_field():
    response = client.post(
        "/urgency/score",
        json={
            "merit_score": 0.8,
            "case_age_days": 100,
            "days_since_last_hearing": 30,
            "hearing_count": 5,
        },
    )

    assert response.status_code == 422