import uuid

from fastapi.testclient import TestClient

from backend.app.auth.jwt import create_access_token
from backend.app.auth.password import hash_password
from backend.app.db.session import SessionLocal
from backend.app.main import app
from backend.app.models.user import User
from backend.app.models.case import Case
from backend.app.models.merit_score import MeritScore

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

def test_score_case_persists_merit_score():
    user_id = create_test_judge()
    db = SessionLocal()

    case = Case(
        case_number=f"MERIT-{uuid.uuid4()}",
        title="Merit Test Case",
        case_type="CIVIL",
        category="TEST",
    )

    db.add(case)
    db.commit()
    db.refresh(case)

    try:
        response = client.post(
            f"/merit/cases/{case.id}/score",
            headers=get_auth_headers(user_id),
            json={
                "legal_relevance": 0.9,
                "factual_clarity": 0.8,
                "urgency": 0.7,
                "public_interest": 0.6,
                "procedural_completeness": 0.9,
            },
        )

        assert response.status_code == 200

        data = response.json()

        assert data["case_id"] == str(case.id)
        assert data["merit_score"] == 0.795
        assert data["decision"] == "HIGH_MERIT"

        saved = db.query(MeritScore).filter(
            MeritScore.case_id == case.id
        ).first()

        assert saved is not None
        assert saved.merit_score == 0.795
        assert saved.decision == "HIGH_MERIT"

    finally:
        db.delete(case)
        db.commit()
        db.close()
        delete_test_user(user_id)


def test_score_case_returns_404_for_missing_case():
    user_id = create_test_judge()

    try:
        response = client.post(
            "/merit/cases/00000000-0000-0000-0000-000000000000/score",
            headers=get_auth_headers(user_id),
            json={
                "legal_relevance": 0.9,
                "factual_clarity": 0.8,
                "urgency": 0.7,
                "public_interest": 0.6,
                "procedural_completeness": 0.9,
            },
        )

        assert response.status_code == 404
        assert response.json()["detail"] == "Case not found"

    finally:
        delete_test_user(user_id)
   