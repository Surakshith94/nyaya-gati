from datetime import date
import uuid

from fastapi.testclient import TestClient

from backend.app.db.session import SessionLocal
from backend.app.main import app
from backend.app.models.timeline_prediction import TimelinePrediction
from backend.app.auth.jwt import create_access_token
from backend.app.auth.password import hash_password
from backend.app.models.user import User
from backend.app.schemas.rbac import UserRole


client = TestClient(app)

def create_test_judge():
    db = SessionLocal()
    user = User(
        username=f"timeline-judge-{uuid.uuid4()}",
        password_hash=hash_password("Test@12345"),
        role=UserRole.JUDGE.value,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    user_id = user.id
    db.close()
    return user_id


def delete_test_user(user_id):
    db = SessionLocal()
    user = db.get(User, user_id)
    if user:
        db.delete(user)
        db.commit()
    db.close()


def get_auth_headers(user_id):
    token = create_access_token(
        user_id=str(user_id),
        role=UserRole.JUDGE.value,
    )
    return {"Authorization": f"Bearer {token}"}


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

    user_id = create_test_judge()

    try:
        response = client.post(
            "/timeline/predict",
            headers=get_auth_headers(user_id),
            json=payload,
        )
    finally:
        delete_test_user(user_id)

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
    user_id = create_test_judge()

    try:
        payload = VALID_PAYLOAD.copy()
        payload["case_age_days"] = -1

        response = client.post(
            "/timeline/predict",
            headers=get_auth_headers(user_id),
            json=payload,
        )

        assert response.status_code == 422
    finally:
        delete_test_user(user_id)

def test_negative_hearing_count_rejected():
    user_id = create_test_judge()

    try:
        payload = VALID_PAYLOAD.copy()
        payload["hearing_count_so_far"] = -1

        response = client.post(
            "/timeline/predict",
            headers=get_auth_headers(user_id),
            json=payload,
        )

        assert response.status_code == 422
    finally:
        delete_test_user(user_id)

def test_invalid_has_hearings_rejected():
    user_id = create_test_judge()

    try:
        payload = VALID_PAYLOAD.copy()
        payload["has_hearings"] = 2

        response = client.post(
            "/timeline/predict",
            headers=get_auth_headers(user_id),
            json=payload,
        )

        assert response.status_code == 422
    finally:
        delete_test_user(user_id)


def test_missing_required_field_rejected():
    user_id = create_test_judge()

    try:
        payload = VALID_PAYLOAD.copy()
        del payload["case_category"]

        response = client.post(
            "/timeline/predict",
            headers=get_auth_headers(user_id),
            json=payload,
        )

        assert response.status_code == 422
    finally:
        delete_test_user(user_id)

def test_case_not_found():
    user_id = create_test_judge()

    try:
        payload = VALID_PAYLOAD.copy()
        payload["case_id"] = "00000000-0000-0000-0000-000000000001"

        response = client.post(
            "/timeline/predict",
            headers=get_auth_headers(user_id),
            json=payload,
        )

        assert response.status_code == 404
        assert response.json()["detail"] == "Case not found"
    finally:
        delete_test_user(user_id)

def test_timeline_history_returns_predictions(test_case):
    db = SessionLocal()

    try:
        first = TimelinePrediction(
            case_id=test_case.id,
            snapshot_date=date(2025, 1, 1),
            predicted_total_duration_days=76.37,
            predicted_remaining_duration_days=16.37,
            confidence_interval_lower_days=10.0,
            confidence_interval_upper_days=22.0,
            confidence_level=0.9,
            estimated_disposal_date_lower=date(2025, 3, 8),
            estimated_disposal_date_upper=date(2025, 3, 28),
            estimated_disposal_date=date(2025, 3, 18),
            model_name="ncltm_timeline_gb_absolute_error",
            model_version="1.0",
        )

        second = TimelinePrediction(
            case_id=test_case.id,
            snapshot_date=date(2025, 2, 1),
            predicted_total_duration_days=80.25,
            predicted_remaining_duration_days=20.25,
            confidence_interval_lower_days=14.0,
            confidence_interval_upper_days=27.0,
            confidence_level=0.9,
            estimated_disposal_date_lower=date(2025, 4, 8),
            estimated_disposal_date_upper=date(2025, 5, 6),
            estimated_disposal_date=date(2025, 4, 22),
            model_name="ncltm_timeline_gb_absolute_error",
            model_version="1.0",
        )

        db.add_all([first, second])
        db.commit()
    finally:
        db.close()

    user_id = create_test_judge()

    try:
        response = client.get(
            f"/timeline/cases/{test_case.id}/history",
            headers=get_auth_headers(user_id),
        )
    finally:
        delete_test_user(user_id)

    assert response.status_code == 200

    data = response.json()

    assert data["case_id"] == str(test_case.id)
    assert len(data["predictions"]) == 2

    assert (
        data["predictions"][0]["snapshot_date"]
        == "2025-01-01"
    )

    assert (
        data["predictions"][1]["snapshot_date"]
        == "2025-02-01"
    )


def test_timeline_history_empty(test_case):
    user_id = create_test_judge()

    try:
        response = client.get(
            f"/timeline/cases/{test_case.id}/history",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200

        data = response.json()

        assert data["case_id"] == str(test_case.id)
        assert data["predictions"] == []
    finally:
        delete_test_user(user_id)


def test_timeline_history_case_not_found():
    user_id = create_test_judge()

    try:
        response = client.get(
            "/timeline/cases/00000000-0000-0000-0000-000000000001/history",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 404
        assert response.json()["detail"] == "Case not found"
    finally:
        delete_test_user(user_id)

def test_get_timeline_prediction(test_case, db_session):
    prediction = TimelinePrediction(
        case_id=test_case.id,
        snapshot_date=date(2025, 1, 15),
        predicted_total_duration_days=120.0,
        predicted_remaining_duration_days=80.0,
        confidence_interval_lower_days=60.0,
        confidence_interval_upper_days=100.0,
        confidence_level=0.9,
        estimated_disposal_date_lower=date(2025, 4, 15),
        estimated_disposal_date_upper=date(2025, 6, 15),
        estimated_disposal_date=date(2025, 5, 15),
        model_name="ncltm_timeline_gb_absolute_error",
        model_version="1.0",
    )

    db_session.add(prediction)
    db_session.commit()
    db_session.refresh(prediction)

    user_id = create_test_judge()

    try:
        response = client.get(
            f"/timeline/predictions/{prediction.id}",
            headers=get_auth_headers(user_id),
        )
    finally:
        delete_test_user(user_id)

    assert response.status_code == 200

    data = response.json()

    assert data["id"] == str(prediction.id)
    assert data["case_id"] == str(test_case.id)
    assert data["snapshot_date"] == "2025-01-15"
    assert data["predicted_total_duration_days"] == 120.0
    assert data["predicted_remaining_duration_days"] == 80.0
    assert data["estimated_disposal_date"] == "2025-05-15"
    assert data["model_name"] == "ncltm_timeline_gb_absolute_error"
    assert data["model_version"] == "1.0"


def test_get_timeline_prediction_not_found():
    user_id = create_test_judge()

    try:
        prediction_id = uuid.uuid4()

        response = client.get(
            f"/timeline/predictions/{prediction_id}",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 404
        assert response.json()["detail"] == "Timeline prediction not found"
    finally:
        delete_test_user(user_id)

