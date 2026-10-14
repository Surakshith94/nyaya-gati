import uuid

from fastapi.testclient import TestClient

from backend.app.auth.jwt import create_access_token
from backend.app.auth.password import hash_password
from backend.app.db.session import SessionLocal
from backend.app.main import app
from backend.app.models.user import User


client = TestClient(app)


def create_test_judge():
    db = SessionLocal()

    username = f"urgency-test-{uuid.uuid4()}"

    user = User(
        username=username,
        password_hash=hash_password("Password@123"),
        role="JUDGE",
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
        role="JUDGE",
    )

    return {
        "Authorization": f"Bearer {token}",
    }


def test_urgency_score_api():
    user_id = create_test_judge()

    try:
        response = client.post(
            "/urgency/score",
            headers=get_auth_headers(user_id),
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

    finally:
        delete_test_user(user_id)


def test_urgency_score_api_invalid_value():
    user_id = create_test_judge()

    try:
        response = client.post(
            "/urgency/score",
            headers=get_auth_headers(user_id),
            json={
                "merit_score": 1.5,
                "case_age_days": 100,
                "days_since_last_hearing": 30,
                "hearing_count": 5,
                "predicted_remaining_days": 100,
            },
        )

        assert response.status_code == 422

    finally:
        delete_test_user(user_id)


def test_urgency_score_api_missing_field():
    user_id = create_test_judge()

    try:
        response = client.post(
            "/urgency/score",
            headers=get_auth_headers(user_id),
            json={
                "merit_score": 0.8,
                "case_age_days": 100,
                "days_since_last_hearing": 30,
                "hearing_count": 5,
            },
        )

        assert response.status_code == 422

    finally:
        delete_test_user(user_id)

def test_clerk_cannot_score_urgency():
    user_id = create_test_judge()

    try:
        db = SessionLocal()
        user = db.get(User, user_id)
        user.role = "CLERK"
        db.commit()
        db.close()

        response = client.post(
            "/urgency/score",
            headers=get_auth_headers(user_id),
            json={
                "merit_score": 0.8,
                "case_age_days": 1000,
                "days_since_last_hearing": 90,
                "hearing_count": 5,
                "predicted_remaining_days": 200,
            },
        )

        assert response.status_code == 403
        assert response.json()["detail"] == "Permission denied"

    finally:
        delete_test_user(user_id)