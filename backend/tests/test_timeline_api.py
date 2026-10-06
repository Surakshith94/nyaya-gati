from fastapi.testclient import TestClient

from backend.app.db.session import SessionLocal
from backend.app.main import app
from backend.app.models.timeline_prediction import TimelinePrediction


client = TestClient(app)


VALID_PAYLOAD = {
    "case_id": "00000000-0000-0000-0000-000000000001",
    "case_type": "Company Petition IB (IBC)",
    "case_category": "IBC",
    "case_nature": "Main",
    "case_age_days": 60,
    "hearing_count_so_far": 2,
    "days_since_last_hearing": 5,
    "has_hearings": 1,
    "snapshot_date": "2025-01-01",
}


def test_timeline_prediction_success(test_case):
    payload = VALID_PAYLOAD.copy()
    payload["case_id"] = str(test_case.id)

    response = client.post(
        "/timeline/predict",
        json=payload,
    )

    assert response.status_code == 200

    data = response.json()

    assert "predicted_total_duration_days" in data
    assert "predicted_remaining_duration_days" in data
    assert "estimated_disposal_date" in data

    assert data["predicted_total_duration_days"] >= 0
    assert data["predicted_remaining_duration_days"] >= 0

    db = SessionLocal()

    try:
        saved_prediction = (
            db.query(TimelinePrediction)
            .filter(TimelinePrediction.case_id == test_case.id)
            .first()
        )

        assert saved_prediction is not None
        assert saved_prediction.case_id == test_case.id
        assert saved_prediction.predicted_total_duration_days >= 0
        assert saved_prediction.predicted_remaining_duration_days >= 0
    finally:
        db.close()


def test_negative_case_age_rejected():
    payload = VALID_PAYLOAD.copy()
    payload["case_age_days"] = -1

    response = client.post(
        "/timeline/predict",
        json=payload,
    )

    assert response.status_code == 422


def test_negative_hearing_count_rejected():
    payload = VALID_PAYLOAD.copy()
    payload["hearing_count_so_far"] = -1

    response = client.post(
        "/timeline/predict",
        json=payload,
    )

    assert response.status_code == 422


def test_invalid_has_hearings_rejected():
    payload = VALID_PAYLOAD.copy()
    payload["has_hearings"] = 2

    response = client.post(
        "/timeline/predict",
        json=payload,
    )

    assert response.status_code == 422


def test_missing_required_field_rejected():
    payload = VALID_PAYLOAD.copy()
    del payload["case_category"]

    response = client.post(
        "/timeline/predict",
        json=payload,
    )

    assert response.status_code == 422

def test_case_not_found():
    payload = VALID_PAYLOAD.copy()
    payload["case_id"] = "00000000-0000-0000-0000-000000000001"

    response = client.post(
        "/timeline/predict",
        json=payload,
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Case not found"