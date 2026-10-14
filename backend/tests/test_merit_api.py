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

    username = f"merit-test-{uuid.uuid4()}"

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


def test_merit_score_api_high():
    user_id = create_test_judge()

    try:
        response = client.post(
            "/merit/score",
            headers=get_auth_headers(user_id),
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

    finally:
        delete_test_user(user_id)


def test_merit_score_api_invalid_value():
    user_id = create_test_judge()

    try:
        response = client.post(
            "/merit/score",
            headers=get_auth_headers(user_id),
            json={
                "legal_relevance": 1.5,
                "factual_clarity": 0.5,
                "urgency": 0.5,
                "public_interest": 0.5,
                "procedural_completeness": 0.5,
            },
        )

        assert response.status_code == 422

    finally:
        delete_test_user(user_id)


def test_merit_score_api_missing_field():
    user_id = create_test_judge()

    try:
        response = client.post(
            "/merit/score",
            headers=get_auth_headers(user_id),
            json={
                "legal_relevance": 0.5,
                "factual_clarity": 0.5,
                "urgency": 0.5,
                "public_interest": 0.5,
            },
        )

        assert response.status_code == 422

    finally:
        delete_test_user(user_id)

def test_clerk_cannot_score_merit():
    user_id = create_test_judge()

    try:
        # Change the database user's role to CLERK
        db = SessionLocal()
        user = db.get(User, user_id)
        user.role = "CLERK"
        db.commit()
        db.close()

        response = client.post(
            "/merit/score",
            headers=get_auth_headers(user_id),
            json={
                "legal_relevance": 1.0,
                "factual_clarity": 1.0,
                "urgency": 1.0,
                "public_interest": 1.0,
                "procedural_completeness": 1.0,
            },
        )

        assert response.status_code == 403
        assert response.json()["detail"] == "Permission denied"

    finally:
        delete_test_user(user_id)

def test_timeline_requires_authentication(test_case):
    response = client.get(
        f"/timeline/cases/{test_case.id}/history"
    )

    assert response.status_code == 401