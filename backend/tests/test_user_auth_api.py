import uuid

from fastapi.testclient import TestClient

from backend.app.auth.jwt import create_access_token
from backend.app.auth.password import hash_password
from backend.app.db.session import SessionLocal
from backend.app.main import app
from backend.app.models.user import User


client = TestClient(app)


def create_test_user(role: str):
    db = SessionLocal()

    username = f"test-{role.lower()}-{uuid.uuid4()}"

    user = User(
        username=username,
        password_hash=hash_password("Password@123"),
        role=role,
        is_active=True,
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    user_id = user.id
    db.close()

    return user_id, username


def delete_test_user(user_id):
    db = SessionLocal()

    user = db.get(User, user_id)

    if user:
        db.delete(user)
        db.commit()

    db.close()


def test_create_user_without_token_is_rejected():
    response = client.post(
        "/users/",
        json={
            "username": f"no-token-{uuid.uuid4()}",
            "password": "Password@123",
            "role": "CLERK",
        },
    )

    assert response.status_code == 401


def test_admin_can_create_user():
    admin_id, admin_username = create_test_user("ADMIN")

    created_username = f"admin-created-{uuid.uuid4()}"

    try:
        token = create_access_token(
            user_id=str(admin_id),
            role="ADMIN",
        )

        response = client.post(
            "/users/",
            headers={
                "Authorization": f"Bearer {token}",
            },
            json={
                "username": created_username,
                "password": "Password@123",
                "role": "CLERK",
            },
        )

        assert response.status_code == 200
        assert response.json()["username"] == created_username
        assert response.json()["role"] == "CLERK"

    finally:
        delete_test_user(admin_id)

        db = SessionLocal()
        created_user = (
            db.query(User)
            .filter(User.username == created_username)
            .first()
        )

        if created_user:
            db.delete(created_user)
            db.commit()

        db.close()


def test_judge_cannot_create_user():
    judge_id, judge_username = create_test_user("JUDGE")

    try:
        token = create_access_token(
            user_id=str(judge_id),
            role="JUDGE",
        )

        response = client.post(
            "/users/",
            headers={
                "Authorization": f"Bearer {token}",
            },
            json={
                "username": f"judge-created-{uuid.uuid4()}",
                "password": "Password@123",
                "role": "CLERK",
            },
        )

        assert response.status_code == 403
        assert response.json()["detail"] == "Permission denied"

    finally:
        delete_test_user(judge_id)

def test_auth_me_returns_current_user():
    user_id, username = create_test_user("CLERK")

    try:
        token = create_access_token(
            user_id=str(user_id),
            role="CLERK",
        )

        response = client.get(
            "/auth/me",
            headers={
                "Authorization": f"Bearer {token}",
            },
        )

        assert response.status_code == 200
        assert response.json()["username"] == username
        assert response.json()["role"] == "CLERK"

    finally:
        delete_test_user(user_id)


def test_auth_me_normalizes_lawyer_role_alias():
    user_id, username = create_test_user("ADVOCATE")

    try:
        token = create_access_token(
            user_id=str(user_id),
            role="ADVOCATE",
        )
        response = client.get(
            "/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        assert response.json()["username"] == username
        assert response.json()["role"] == "LAWYER"
    finally:
        delete_test_user(user_id)


def test_lawyer_cannot_access_judge_dashboard():
    user_id, _ = create_test_user("ADVOCATE")

    try:
        token = create_access_token(
            user_id=str(user_id),
            role="ADVOCATE",
        )
        response = client.get(
            "/dashboard/judge",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 403
    finally:
        delete_test_user(user_id)


def test_admin_can_list_users():
    admin_id, admin_username = create_test_user("ADMIN")
    clerk_id, clerk_username = create_test_user("CLERK")

    try:
        token = create_access_token(
            user_id=str(admin_id),
            role="ADMIN",
        )

        response = client.get(
            "/users/",
            headers={
                "Authorization": f"Bearer {token}",
            },
        )

        assert response.status_code == 200

        usernames = [user["username"] for user in response.json()]

        assert admin_username in usernames
        assert clerk_username in usernames

    finally:
        delete_test_user(admin_id)
        delete_test_user(clerk_id)