import uuid
from pathlib import Path
from fastapi.testclient import TestClient
from sqlalchemy import delete

from backend.app.auth.jwt import create_access_token
from backend.app.auth.password import hash_password
from backend.app.db.session import SessionLocal
from backend.app.main import app
from backend.app.models.case import Case
from backend.app.models.document import Document
from backend.app.models.user import User
from backend.app.schemas.rbac import UserRole


client = TestClient(app)


def create_test_admin():
    db = SessionLocal()

    user = User(
        username=f"document-admin-{uuid.uuid4()}",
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


def create_test_case():
    db = SessionLocal()

    case = Case(
        case_number=f"DOC-TEST-{uuid.uuid4()}",
        title="Document Test Case",
        case_type="CIVIL",
        category="GENERAL",
        description="Case used for document API tests",
        filing_date="2026-10-13",
        status="PENDING",
    )

    db.add(case)
    db.commit()
    db.refresh(case)

    case_id = case.id
    db.close()

    return case_id


def delete_test_data(user_id, case_id):
    db = SessionLocal()

    if case_id:
        db.execute(
            delete(Document).where(Document.case_id == case_id)
        )

        case = db.get(Case, case_id)
        if case:
            db.delete(case)

    user = db.get(User, user_id)
    if user:
        db.delete(user)

    db.commit()
    db.close()


def get_auth_headers(user_id):
    token = create_access_token(
        user_id=str(user_id),
        role=UserRole.ADMIN.value,
    )

    return {
        "Authorization": f"Bearer {token}",
    }


def test_create_document():
    user_id = create_test_admin()
    case_id = create_test_case()

    try:
        response = client.post(
            "/documents",
            json={
                "case_id": str(case_id),
                "filename": "petition.pdf",
                "document_type": "PETITION",
                "content_type": "application/pdf",
                "file_path": "uploads/petition.pdf",
            },
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 201

        data = response.json()

        assert data["case_id"] == str(case_id)
        assert data["filename"] == "petition.pdf"
        assert data["document_type"] == "PETITION"
        assert data["content_type"] == "application/pdf"
        assert data["file_path"] == "uploads/petition.pdf"
        assert data["extraction_status"] == "PENDING"
        assert data["extracted_text"] is None
        assert "id" in data

    finally:
        delete_test_data(user_id, case_id)


def test_get_document():
    user_id = create_test_admin()
    case_id = create_test_case()

    try:
        create_response = client.post(
            "/documents",
            json={
                "case_id": str(case_id),
                "filename": "judgment.pdf",
                "document_type": "JUDGMENT",
                "content_type": "application/pdf",
                "file_path": "uploads/judgment.pdf",
            },
            headers=get_auth_headers(user_id),
        )

        assert create_response.status_code == 201

        document_id = create_response.json()["id"]

        response = client.get(
            f"/documents/{document_id}",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200

        data = response.json()

        assert data["id"] == document_id
        assert data["case_id"] == str(case_id)
        assert data["filename"] == "judgment.pdf"

    finally:
        delete_test_data(user_id, case_id)


def test_list_case_documents():
    user_id = create_test_admin()
    case_id = create_test_case()

    try:
        for filename in ("petition.pdf", "evidence.pdf"):
            response = client.post(
                "/documents",
                json={
                    "case_id": str(case_id),
                    "filename": filename,
                    "document_type": "CASE_DOCUMENT",
                    "content_type": "application/pdf",
                    "file_path": f"uploads/{filename}",
                },
                headers=get_auth_headers(user_id),
            )

            assert response.status_code == 201

        response = client.get(
            f"/documents/case/{case_id}",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200

        data = response.json()

        assert isinstance(data, list)
        assert len(data) == 2
        assert {item["filename"] for item in data} == {
            "petition.pdf",
            "evidence.pdf",
        }

    finally:
        delete_test_data(user_id, case_id)


def test_get_document_not_found():
    user_id = create_test_admin()

    try:
        document_id = uuid.uuid4()

        response = client.get(
            f"/documents/{document_id}",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 404

    finally:
        delete_test_data(user_id, None)

def test_extract_text_document(tmp_path):
    user_id = create_test_admin()
    case_id = create_test_case()

    try:
        document_path = tmp_path / "petition.txt"
        document_path.write_text(
            "This is the petition text for extraction testing.",
            encoding="utf-8",
        )

        create_response = client.post(
            "/documents",
            json={
                "case_id": str(case_id),
                "filename": "petition.txt",
                "document_type": "PETITION",
                "content_type": "text/plain",
                "file_path": str(document_path),
            },
            headers=get_auth_headers(user_id),
        )

        assert create_response.status_code == 201

        document_id = create_response.json()["id"]

        response = client.post(
            f"/documents/{document_id}/extract",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200

        data = response.json()

        assert data["extraction_status"] == "COMPLETED"
        assert data["extracted_text"] == (
            "This is the petition text for extraction testing."
        )

    finally:
        delete_test_data(user_id, case_id)


def test_extract_document_file_not_found():
    user_id = create_test_admin()
    case_id = create_test_case()

    try:
        create_response = client.post(
            "/documents",
            json={
                "case_id": str(case_id),
                "filename": "missing.txt",
                "document_type": "PETITION",
                "content_type": "text/plain",
                "file_path": "uploads/missing.txt",
            },
            headers=get_auth_headers(user_id),
        )

        assert create_response.status_code == 201

        document_id = create_response.json()["id"]

        response = client.post(
            f"/documents/{document_id}/extract",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 404
        assert "Document file not found" in response.json()["detail"]

    finally:
        delete_test_data(user_id, case_id)

def test_upload_document(tmp_path):
    user_id = create_test_admin()
    case_id = create_test_case()

    try:
        response = client.post(
            "/documents/upload",
            data={
                "case_id": str(case_id),
                "document_type": "PETITION",
            },
            files={
                "file": (
                    "petition.txt",
                    b"This petition was uploaded for testing.",
                    "text/plain",
                )
            },
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 201

        data = response.json()

        assert data["case_id"] == str(case_id)
        assert data["filename"] == "petition.txt"
        assert data["document_type"] == "PETITION"
        assert data["content_type"] == "text/plain"
        assert data["extraction_status"] == "PENDING"
        assert data["extracted_text"] is None

        uploaded_path = Path(data["file_path"])
        assert uploaded_path.exists()

        assert uploaded_path.read_text(encoding="utf-8") == (
            "This petition was uploaded for testing."
        )

        uploaded_path.unlink()

    finally:
        delete_test_data(user_id, case_id)


def test_litigant_cannot_access_case_documents():
    db = SessionLocal()
    litigant = User(
        username=f"document-litigant-{uuid.uuid4()}",
        password_hash=hash_password("Test@12345"),
        role=UserRole.LITIGANT.value,
        is_active=True,
    )
    db.add(litigant)
    db.flush()
    case = Case(
        case_number=f"DOC-LITIGANT-{uuid.uuid4()}",
        title="Litigant document restriction",
        case_type="CIVIL",
        status="PENDING",
        litigant_id=litigant.id,
    )
    db.add(case)
    db.commit()
    litigant_id = litigant.id
    case_id = case.id
    db.close()

    try:
        token = create_access_token(
            user_id=str(litigant_id),
            role=UserRole.LITIGANT.value,
        )
        response = client.get(
            f"/documents/case/{case_id}",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 403
    finally:
        delete_test_data(litigant_id, case_id)