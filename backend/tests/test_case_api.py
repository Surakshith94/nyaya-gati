import uuid

from fastapi.testclient import TestClient

from backend.app.auth.jwt import create_access_token
from backend.app.auth.password import hash_password
from backend.app.db.session import SessionLocal
from backend.app.main import app
from backend.app.models.user import User
from backend.app.schemas.rbac import UserRole


client = TestClient(app)


def create_test_admin():
    db = SessionLocal()

    user = User(
        username=f"case-admin-{uuid.uuid4()}",
        password_hash=hash_password("Test@12345"),
        role=UserRole.ADMIN.value,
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


def get_auth_headers(user_id, role=UserRole.ADMIN.value):
    token = create_access_token(
        user_id=str(user_id),
        role=role,
    )

    return {
        "Authorization": f"Bearer {token}",
    }


def test_create_case():
    user_id = create_test_admin()

    try:
        response = client.post(
            "/cases/",
            json={
                "case_number": f"TEST-{uuid.uuid4()}",
                "title": "Test Case",
                "case_type": "CIVIL",
                "category": "GENERAL",
                "description": "Test case description",
                "filing_date": "2026-10-13",
                "status": "PENDING",
            },
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200

        data = response.json()

        assert data["title"] == "Test Case"
        assert data["case_type"] == "CIVIL"
        assert data["status"] == "PENDING"
        assert "id" in data

    finally:
        delete_test_user(user_id)


def test_get_case():
    user_id = create_test_admin()

    try:
        create_response = client.post(
            "/cases/",
            json={
                "case_number": f"TEST-{uuid.uuid4()}",
                "title": "Case Retrieval Test",
                "case_type": "CIVIL",
                "category": "GENERAL",
                "description": "Testing case retrieval",
                "filing_date": "2026-10-13",
                "status": "PENDING",
            },
            headers=get_auth_headers(user_id),
        )

        assert create_response.status_code == 200

        case_id = create_response.json()["id"]

        response = client.get(
            f"/cases/{case_id}",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200

        data = response.json()

        assert data["id"] == case_id
        assert data["title"] == "Case Retrieval Test"
        assert data["case_type"] == "CIVIL"
        assert data["status"] == "PENDING"

    finally:
        delete_test_user(user_id)

def test_judge_cannot_create_case():
    user_id = create_test_admin()

    try:
        db = SessionLocal()
        user = db.get(User, user_id)
        user.role = UserRole.JUDGE.value
        db.commit()
        db.close()

        response = client.post(
            "/cases/",
            json={
                "case_number": f"TEST-{uuid.uuid4()}",
                "title": "Unauthorized Case",
                "case_type": "CIVIL",
                "category": "GENERAL",
                "description": "Should not be created by judge",
                "filing_date": "2026-10-13",
                "status": "PENDING",
            },
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 403

    finally:
        delete_test_user(user_id)

def test_create_case_requires_authentication():
    response = client.post(
        "/cases/",
        json={
            "case_number": f"TEST-{uuid.uuid4()}",
            "title": "Unauthenticated Case",
            "case_type": "CIVIL",
            "category": "GENERAL",
            "description": "Should not be created",
            "filing_date": "2026-10-13",
            "status": "PENDING",
        },
    )

    assert response.status_code == 401

def test_list_cases():
    user_id = create_test_admin()

    try:
        create_response = client.post(
            "/cases/",
            json={
                "case_number": f"TEST-{uuid.uuid4()}",
                "title": "Case List Test",
                "case_type": "CIVIL",
                "category": "GENERAL",
                "description": "Testing case listing",
                "filing_date": "2026-10-13",
                "status": "PENDING",
            },
            headers=get_auth_headers(user_id),
        )

        assert create_response.status_code == 200

        response = client.get(
            "/cases/",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200

        data = response.json()

        assert isinstance(data, list)
        assert any(
            case["id"] == create_response.json()["id"]
            for case in data
        )

    finally:
        delete_test_user(user_id)

def test_update_case():
    user_id = create_test_admin()

    try:
        create_response = client.post(
            "/cases/",
            json={
                "case_number": f"TEST-{uuid.uuid4()}",
                "title": "Original Case",
                "case_type": "CIVIL",
                "category": "GENERAL",
                "description": "Original description",
                "filing_date": "2026-10-13",
                "status": "PENDING",
            },
            headers=get_auth_headers(user_id),
        )

        assert create_response.status_code == 200

        case_id = create_response.json()["id"]

        response = client.put(
            f"/cases/{case_id}",
            json={
                "title": "Updated Case",
                "status": "IN_PROGRESS",
            },
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200

        data = response.json()

        assert data["id"] == case_id
        assert data["title"] == "Updated Case"
        assert data["status"] == "IN_PROGRESS"
        assert data["case_type"] == "CIVIL"

    finally:
        delete_test_user(user_id)


def test_create_case_rejects_invalid_case_type():
    user_id = create_test_admin()

    try:
        response = client.post(
            "/cases/",
            json={
                "case_number": f"TEST-{uuid.uuid4()}",
                "title": "Invalid Case Type",
                "case_type": "FAMILY",
                "category": "GENERAL",
                "description": "Should be rejected",
                "filing_date": "2026-10-13",
                "status": "PENDING",
            },
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 422

    finally:
        delete_test_user(user_id)