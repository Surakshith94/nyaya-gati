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
        username=f"petition-admin-{uuid.uuid4()}",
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
            "case_number": f"PETITION-{uuid.uuid4()}",
            "title": "Petition Test Case",
            "case_type": "CIVIL",
            "category": "GENERAL",
            "description": "Case for petition API tests",
            "filing_date": "2026-10-14",
            "status": "PENDING",
        },
        headers=get_auth_headers(user_id),
    )

    assert response.status_code == 200

    return response.json()["id"]


def test_create_petition():
    user_id = create_test_admin()

    try:
        case_id = create_test_case(user_id)

        response = client.post(
            "/petitions/",
            json={
                "case_id": case_id,
                "petition_number": f"PET-{uuid.uuid4()}",
                "petition_type": "WRIT",
                "title": "Test Petition",
                "description": "Test petition description",
            },
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200

        data = response.json()

        assert data["case_id"] == case_id
        assert data["petition_type"] == "WRIT"
        assert data["title"] == "Test Petition"
        assert data["status"] == "SUBMITTED"
        assert data["description"] == "Test petition description"
        assert data["rejection_reason"] is None
        assert data["resubmission_count"] == 0

    finally:
        delete_test_user(user_id)


def test_get_petition():
    user_id = create_test_admin()

    try:
        case_id = create_test_case(user_id)

        create_response = client.post(
            "/petitions/",
            json={
                "case_id": case_id,
                "petition_number": f"PET-{uuid.uuid4()}",
                "petition_type": "CIVIL",
                "title": "Get Petition Test",
            },
            headers=get_auth_headers(user_id),
        )

        assert create_response.status_code == 200

        petition_id = create_response.json()["id"]

        response = client.get(
            f"/petitions/{petition_id}",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200
        assert response.json()["id"] == petition_id
        assert response.json()["resubmission_count"] == 0

    finally:
        delete_test_user(user_id)


def test_list_case_petitions():
    user_id = create_test_admin()

    try:
        case_id = create_test_case(user_id)

        for title in ["First Petition", "Second Petition"]:
            response = client.post(
                "/petitions/",
                json={
                    "case_id": case_id,
                    "petition_number": f"PET-{uuid.uuid4()}",
                    "petition_type": "CIVIL",
                    "title": title,
                },
                headers=get_auth_headers(user_id),
            )

            assert response.status_code == 200

        response = client.get(
            f"/petitions/case/{case_id}",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200

        data = response.json()

        assert len(data) == 2
        assert data[0]["title"] == "First Petition"
        assert data[1]["title"] == "Second Petition"
        assert data[0]["resubmission_count"] == 0
        assert data[1]["resubmission_count"] == 0

    finally:
        delete_test_user(user_id)


def test_update_petition():
    user_id = create_test_admin()

    try:
        case_id = create_test_case(user_id)

        create_response = client.post(
            "/petitions/",
            json={
                "case_id": case_id,
                "petition_number": f"PET-{uuid.uuid4()}",
                "petition_type": "WRIT",
                "title": "Original Petition",
            },
            headers=get_auth_headers(user_id),
        )

        assert create_response.status_code == 200

        petition_id = create_response.json()["id"]

        response = client.put(
            f"/petitions/{petition_id}",
            json={
                "title": "Updated Petition",
                "status": "REJECTED",
                "rejection_reason": "Incomplete documentation",
            },
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200

        data = response.json()

        assert data["id"] == petition_id
        assert data["title"] == "Updated Petition"
        assert data["status"] == "REJECTED"
        assert data["rejection_reason"] == "Incomplete documentation"
        assert data["petition_type"] == "WRIT"
        assert data["resubmission_count"] == 0

    finally:
        delete_test_user(user_id)


def test_get_missing_petition():
    user_id = create_test_admin()

    try:
        missing_id = str(uuid.uuid4())

        response = client.get(
            f"/petitions/{missing_id}",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 404
        assert response.json()["detail"] == "Petition not found"

    finally:
        delete_test_user(user_id)


def test_create_petition_requires_authentication():
    response = client.post(
        "/petitions/",
        json={
            "case_id": str(uuid.uuid4()),
            "petition_number": f"PET-{uuid.uuid4()}",
            "petition_type": "WRIT",
            "title": "Unauthorized Petition",
        },
    )

    assert response.status_code == 401


def test_resubmit_rejected_petition():
    user_id = create_test_admin()

    try:
        case_id = create_test_case(user_id)
        headers = get_auth_headers(user_id)

        petition_response = client.post(
            "/petitions/",
            json={
                "case_id": case_id,
                "petition_number": f"RESUB-{uuid.uuid4()}",
                "petition_type": "REVIEW",
                "title": "Rejected Petition",
                "description": "Test petition",
            },
            headers=headers,
        )

        assert petition_response.status_code == 200

        petition = petition_response.json()

        assert petition["status"] == "SUBMITTED"
        assert petition["resubmission_count"] == 0

        reject_response = client.put(
            f"/petitions/{petition['id']}",
            json={
                "status": "REJECTED",
                "rejection_reason": "Incomplete information",
            },
            headers=headers,
        )

        assert reject_response.status_code == 200

        response = client.post(
            f"/petitions/{petition['id']}/resubmit",
            headers=headers,
        )

        assert response.status_code == 200

        data = response.json()

        assert data["status"] == "SUBMITTED"
        assert data["resubmission_count"] == 1
        assert data["rejection_reason"] is None

    finally:
        delete_test_user(user_id)


def test_resubmit_non_rejected_petition_fails():
    user_id = create_test_admin()

    try:
        case_id = create_test_case(user_id)
        headers = get_auth_headers(user_id)

        petition_response = client.post(
            "/petitions/",
            json={
                "case_id": case_id,
                "petition_number": f"RESUB-{uuid.uuid4()}",
                "petition_type": "REVIEW",
                "title": "Submitted Petition",
            },
            headers=headers,
        )

        assert petition_response.status_code == 200

        petition = petition_response.json()

        response = client.post(
            f"/petitions/{petition['id']}/resubmit",
            headers=headers,
        )

        assert response.status_code == 400
        assert response.json()["detail"] == (
            "Only rejected petitions can be resubmitted"
        )

    finally:
        delete_test_user(user_id)


def test_resubmit_limit_is_enforced():
    user_id = create_test_admin()

    try:
        case_id = create_test_case(user_id)
        headers = get_auth_headers(user_id)

        petition_response = client.post(
            "/petitions/",
            json={
                "case_id": case_id,
                "petition_number": f"RESUB-{uuid.uuid4()}",
                "petition_type": "REVIEW",
                "title": "Limited Resubmissions",
            },
            headers=headers,
        )

        assert petition_response.status_code == 200

        petition = petition_response.json()

        # First resubmission
        reject_response = client.put(
            f"/petitions/{petition['id']}",
            json={
                "status": "REJECTED",
                "rejection_reason": "First rejection",
            },
            headers=headers,
        )

        assert reject_response.status_code == 200

        response = client.post(
            f"/petitions/{petition['id']}/resubmit",
            headers=headers,
        )

        assert response.status_code == 200

        petition = response.json()

        assert petition["resubmission_count"] == 1
        assert petition["status"] == "SUBMITTED"

        # Second resubmission
        reject_response = client.put(
            f"/petitions/{petition['id']}",
            json={
                "status": "REJECTED",
                "rejection_reason": "Second rejection",
            },
            headers=headers,
        )

        assert reject_response.status_code == 200

        response = client.post(
            f"/petitions/{petition['id']}/resubmit",
            headers=headers,
        )

        assert response.status_code == 200

        petition = response.json()

        assert petition["resubmission_count"] == 2
        assert petition["status"] == "SUBMITTED"

        # Third resubmission should fail
        reject_response = client.put(
            f"/petitions/{petition['id']}",
            json={
                "status": "REJECTED",
                "rejection_reason": "Third rejection",
            },
            headers=headers,
        )

        assert reject_response.status_code == 200

        response = client.post(
            f"/petitions/{petition['id']}/resubmit",
            headers=headers,
        )

        assert response.status_code == 400
        assert response.json()["detail"] == (
            "Maximum resubmission limit reached"
        )

    finally:
        delete_test_user(user_id)