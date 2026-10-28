import uuid

from fastapi.testclient import TestClient

from backend.app.auth.jwt import create_access_token
from backend.app.auth.password import hash_password
from backend.app.db.session import SessionLocal
from backend.app.main import app
from backend.app.models.user import User
from backend.app.models.case import Case
from backend.app.models.explanation import CaseExplanation
from backend.app.models.user import User

client = TestClient(app)


def create_test_judge():
    db = SessionLocal()

    username = f"explanation-test-{uuid.uuid4()}"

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


def test_explanation_api():
    user_id = create_test_judge()

    try:
        response = client.post(
            "/explanation/score",
            headers=get_auth_headers(user_id),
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

    finally:
        delete_test_user(user_id)


def test_explanation_api_invalid_merit():
    user_id = create_test_judge()

    try:
        response = client.post(
            "/explanation/score",
            headers=get_auth_headers(user_id),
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

    finally:
        delete_test_user(user_id)


def test_explanation_api_missing_request():
    user_id = create_test_judge()

    try:
        response = client.post(
            "/explanation/score",
            headers=get_auth_headers(user_id),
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

    finally:
        delete_test_user(user_id)

def test_explanation_case_persists_result():
    user_id = create_test_judge()
    db = SessionLocal()

    case = Case(
        case_number=f"EXP-{uuid.uuid4()}",
        title="Explanation Test Case",
        case_type="CIVIL",
        category="TEST",
        status="PENDING",
    )

    db.add(case)
    db.commit()
    db.refresh(case)

    case_id = case.id

    db.close()

    try:
        response = client.post(
            f"/explanation/cases/{case_id}/score",
            headers=get_auth_headers(user_id),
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

        assert data["case_id"] == str(case_id)
        assert data["merit_score"] == 0.67
        assert 0.0 <= data["urgency_score"] <= 1.0
        assert data["final_priority"] in {
            "LOW",
            "MODERATE",
            "HIGH",
            "CRITICAL",
        }

        db = SessionLocal()

        saved = (
            db.query(CaseExplanation)
            .filter(CaseExplanation.case_id == case_id)
            .first()
        )

        assert saved is not None
        assert saved.case_id == case_id
        assert saved.merit_score == 0.67
        assert saved.final_priority == data["final_priority"]

        db.delete(saved)

        case = db.get(Case, case_id)

        if case:
            db.delete(case)

        db.commit()
        db.close()

    finally:
        delete_test_user(user_id)


def test_explanation_case_returns_404_for_missing_case():
    user_id = create_test_judge()

    try:
        missing_case_id = uuid.uuid4()

        response = client.post(
            f"/explanation/cases/{missing_case_id}/score",
            headers=get_auth_headers(user_id),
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

        assert response.status_code == 404
        assert response.json()["detail"] == "Case not found"

    finally:
        delete_test_user(user_id)