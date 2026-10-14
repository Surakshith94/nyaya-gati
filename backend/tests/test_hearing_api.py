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
        username=f"hearing-admin-{uuid.uuid4()}",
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


def create_test_case(user_id):
    response = client.post(
        "/cases/",
        json={
            "case_number": f"HEARING-{uuid.uuid4()}",
            "title": "Hearing Test Case",
            "case_type": "CIVIL",
            "category": "GENERAL",
            "description": "Case for hearing API tests",
            "filing_date": "2026-10-14",
            "status": "PENDING",
        },
        headers=get_auth_headers(user_id),
    )

    assert response.status_code == 200

    return response.json()["id"]


def test_create_hearing():
    user_id = create_test_admin()

    try:
        case_id = create_test_case(user_id)

        response = client.post(
            "/hearings/",
            json={
                "case_id": case_id,
                "hearing_date": "2026-10-20",
                "hearing_type": "INITIAL",
                "status": "SCHEDULED",
                "notes": "Initial hearing",
            },
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200

        data = response.json()

        assert data["case_id"] == case_id
        assert data["hearing_date"] == "2026-10-20"
        assert data["hearing_type"] == "INITIAL"
        assert data["status"] == "SCHEDULED"
        assert data["outcome"] is None
        assert data["notes"] == "Initial hearing"

    finally:
        delete_test_user(user_id)


def test_get_hearing():
    user_id = create_test_admin()

    try:
        case_id = create_test_case(user_id)

        create_response = client.post(
            "/hearings/",
            json={
                "case_id": case_id,
                "hearing_date": "2026-10-21",
                "hearing_type": "ARGUMENT",
                "status": "SCHEDULED",
            },
            headers=get_auth_headers(user_id),
        )

        assert create_response.status_code == 200

        hearing_id = create_response.json()["id"]

        response = client.get(
            f"/hearings/{hearing_id}",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200
        assert response.json()["id"] == hearing_id

    finally:
        delete_test_user(user_id)


def test_list_case_hearings():
    user_id = create_test_admin()

    try:
        case_id = create_test_case(user_id)

        for hearing_date in ["2026-10-20", "2026-10-25"]:
            response = client.post(
                "/hearings/",
                json={
                    "case_id": case_id,
                    "hearing_date": hearing_date,
                    "hearing_type": "REGULAR",
                    "status": "SCHEDULED",
                },
                headers=get_auth_headers(user_id),
            )

            assert response.status_code == 200

        response = client.get(
            f"/hearings/case/{case_id}",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200

        data = response.json()

        assert len(data) == 2
        assert data[0]["hearing_date"] == "2026-10-20"
        assert data[1]["hearing_date"] == "2026-10-25"

    finally:
        delete_test_user(user_id)


def test_update_hearing():
    user_id = create_test_admin()

    try:
        case_id = create_test_case(user_id)

        create_response = client.post(
            "/hearings/",
            json={
                "case_id": case_id,
                "hearing_date": "2026-10-22",
                "hearing_type": "REGULAR",
                "status": "SCHEDULED",
            },
            headers=get_auth_headers(user_id),
        )

        assert create_response.status_code == 200

        hearing_id = create_response.json()["id"]

        response = client.put(
            f"/hearings/{hearing_id}",
            json={
                "status": "COMPLETED",
                "outcome": "Arguments heard",
            },
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200

        data = response.json()

        assert data["id"] == hearing_id
        assert data["status"] == "COMPLETED"
        assert data["outcome"] == "Arguments heard"
        assert data["hearing_type"] == "REGULAR"

    finally:
        delete_test_user(user_id)


def test_get_missing_hearing():
    user_id = create_test_admin()

    try:
        missing_id = str(uuid.uuid4())

        response = client.get(
            f"/hearings/{missing_id}",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 404
        assert response.json()["detail"] == "Hearing not found"

    finally:
        delete_test_user(user_id)


def test_create_hearing_requires_authentication():
    response = client.post(
        "/hearings/",
        json={
            "case_id": str(uuid.uuid4()),
            "hearing_date": "2026-10-20",
            "hearing_type": "INITIAL",
            "status": "SCHEDULED",
        },
    )

    assert response.status_code == 401