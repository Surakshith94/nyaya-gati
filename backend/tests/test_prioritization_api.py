import uuid

from fastapi.testclient import TestClient

from backend.app.auth.jwt import create_access_token
from backend.app.auth.password import hash_password
from backend.app.db.session import SessionLocal
from backend.app.main import app
from backend.app.models.petition import Petition
from backend.app.models.user import User
from backend.app.models.case import Case
from backend.app.models.prioritization import CasePrioritization

client = TestClient(app)


def create_test_judge():
    db = SessionLocal()

    username = f"prioritization-test-{uuid.uuid4()}"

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


def test_prioritization_api():
    user_id = create_test_judge()

    try:
        response = client.post(
            "/prioritization/score",
            headers=get_auth_headers(user_id),
            json={
                "legal_relevance": 1.0,
                "factual_clarity": 1.0,
                "urgency": 1.0,
                "public_interest": 1.0,
                "procedural_completeness": 1.0,
                "case_age_days": 1000,
                "days_since_last_hearing": 90,
                "hearing_count": 5,
                "predicted_remaining_days": 200,
            },
        )

        assert response.status_code == 200

        data = response.json()

        assert "merit_score" in data
        assert "urgency_score" in data
        assert "merit_decision" in data
        assert "urgency_priority" in data
        assert "final_priority" in data

        assert 0.0 <= data["merit_score"] <= 1.0
        assert 0.0 <= data["urgency_score"] <= 1.0

    finally:
        delete_test_user(user_id)


def test_prioritization_api_invalid_merit():
    user_id = create_test_judge()

    try:
        response = client.post(
            "/prioritization/score",
            headers=get_auth_headers(user_id),
            json={
                "legal_provisions": "Section 123",
                "legal_grounds": "Violation of legal rights",
                "legal_precedents": "Relevant precedent",
                "factual_statement": "The petitioner states the facts of the case.",
                "supporting_documents": "Document A, Document B",
                "affected_people_count": -1,
                "public_service_impact": True,
                "public_safety_impact": False,
                "public_resource_environment_impact": False,
                "case_age_days": 100,
                "days_since_last_hearing": 30,
                "hearing_count": 5,
                "predicted_remaining_days": 100,
            },
        )

        assert response.status_code == 422

    finally:
        delete_test_user(user_id)


def test_prioritization_api_missing_field():
    user_id = create_test_judge()

    try:
        response = client.post(
            "/prioritization/score",
            headers=get_auth_headers(user_id),
            json={
                "legal_provisions": "Section 123",
                "legal_grounds": "Violation of legal rights",
                "legal_precedents": "Relevant precedent",
                "factual_statement": "The petitioner states the facts of the case.",
                "supporting_documents": "Document A, Document B",
                "affected_people_count": 10,
                "public_service_impact": True,
                "public_safety_impact": False,
                "public_resource_environment_impact": False,
                "days_since_last_hearing": 30,
                "hearing_count": 5,
                "predicted_remaining_days": 100,
            },
        )

        assert response.status_code == 422

    finally:
        delete_test_user(user_id)

def test_clerk_cannot_prioritize_case():
    user_id = create_test_judge()

    try:
        db = SessionLocal()
        user = db.get(User, user_id)
        user.role = "CLERK"
        db.commit()
        db.close()

        response = client.post(
            "/prioritization/score",
            headers=get_auth_headers(user_id),
            json={
                "legal_relevance": 1.0,
                "factual_clarity": 1.0,
                "urgency": 1.0,
                "public_interest": 1.0,
                "procedural_completeness": 1.0,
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


def test_prioritization_case_persists_result():
    user_id = create_test_judge()
    db = SessionLocal()

    case = Case(
        case_number=f"PRIORITY-{uuid.uuid4()}",
        title="Prioritization Test Case",
        case_type="CIVIL",
        category="TEST",
    )

    db.add(case)
    db.commit()
    db.refresh(case)

    try:
        response = client.post(
            f"/prioritization/cases/{case.id}/score",
            headers=get_auth_headers(user_id),
            json={
                "legal_provisions": "Article 21 of the Constitution",
                "legal_grounds": "Violation of the petitioner's fundamental rights",
                "legal_precedents": "Relevant Supreme Court precedent cited",
                "factual_statement": "The petitioner states the relevant facts and sequence of events.",
                "supporting_documents": "Identity document and supporting case records",
                "affected_people_count": 100,
                "public_service_impact": True,
                "public_safety_impact": False,
                "public_resource_environment_impact": False,
                "case_age_days": 1000,
                "days_since_last_hearing": 90,
                "hearing_count": 5,
                "predicted_remaining_days": 200,
            },
        )

        assert response.status_code == 200

        data = response.json()

        assert data["case_id"] == str(case.id)
        assert "merit_score" in data
        assert "urgency_score" in data
        assert "final_priority" in data

        saved = (
            db.query(CasePrioritization)
            .filter(CasePrioritization.case_id == case.id)
            .first()
        )

        assert saved is not None
        assert saved.final_priority == data["final_priority"]

    finally:
        if "saved" in locals() and saved:
            db.delete(saved)

        db.delete(case)
        db.commit()
        db.close()

        delete_test_user(user_id)
def test_prioritization_case_returns_404_for_missing_case():
    user_id = create_test_judge()

    try:
        response = client.post(
            "/prioritization/cases/00000000-0000-0000-0000-000000000000/score",
            headers=get_auth_headers(user_id),
            json={
                "legal_provisions": "Article 21 of the Constitution",
                "legal_grounds": "Violation of the petitioner's fundamental rights",
                "legal_precedents": "Relevant Supreme Court precedent cited",
                "factual_statement": "The petitioner states the relevant facts and sequence of events.",
                "supporting_documents": "Identity document and supporting case records",
                "affected_people_count": 100,
                "public_service_impact": True,
                "public_safety_impact": False,
                "public_resource_environment_impact": False,
                "case_age_days": 1000,
                "days_since_last_hearing": 90,
                "hearing_count": 5,
                "predicted_remaining_days": 200,
            },
        )

        assert response.status_code == 404
        assert response.json()["detail"] == "Case not found"

    finally:
        delete_test_user(user_id)
        
        
def test_petition_intake_creates_petition_and_priority():
    user_id = create_test_judge()
    db = SessionLocal()
    db_user = db.get(User, user_id)
    db_user.role = "CLERK"
    db.commit()


    case = Case(
        case_number=f"INTAKE-{uuid.uuid4()}",
        title="Petition Intake Test Case",
        case_type="CIVIL",
        category="TEST",
    )

    db.add(case)
    db.commit()
    db.refresh(case)

    try:
        response = client.post(
            "/petitions/intake",
            headers=get_auth_headers(user_id),
            json={
                "case_id": str(case.id),
                "petition_number": f"PET-{uuid.uuid4()}",
                "petition_type": "WRIT",
                "title": "Test Petition",
                "description": "Petition intake integration test",
                "legal_provisions": "Article 21 of the Constitution",
                "legal_grounds": "Violation of the petitioner's fundamental rights",
                "legal_precedents": "Relevant Supreme Court precedent cited",
                "factual_statement": "The petitioner states the relevant facts and sequence of events.",
                "supporting_documents": "Identity document and supporting case records",
                "affected_people_count": 100,
                "public_service_impact": True,
                "public_safety_impact": False,
                "public_resource_environment_impact": False,
            },
        )

        assert response.status_code == 201

        data = response.json()

        assert "petition" in data
        assert "prioritization" in data

        assert data["petition"]["case_id"] == str(case.id)
        assert data["petition"]["status"] == "SUBMITTED"

        assert "merit_score" in data["prioritization"]
        assert "urgency_score" in data["prioritization"]
        assert "final_priority" in data["prioritization"]

        saved = (
            db.query(CasePrioritization)
            .filter(CasePrioritization.case_id == case.id)
            .first()
        )

        assert saved is not None
        assert saved.final_priority == data["prioritization"]["final_priority"]

    finally:
        if "saved" in locals() and saved:
            db.delete(saved)

        petitions = (
            db.query(Petition)
            .filter(Petition.case_id == case.id)
            .all()
        )

        for petition in petitions:
            db.delete(petition)

        db.flush()

        db.delete(case)
        db.commit()
        db.close()

        delete_test_user(user_id)

def test_workflow_queue_returns_ranked_prioritized_case():
    user_id = create_test_judge()
    db = SessionLocal()

    case = Case(
        case_number=f"QUEUE-{uuid.uuid4()}",
        title="Workflow Queue Test Case",
        case_type="CIVIL",
        category="TEST",
        filing_date=__import__("datetime").date.today(),
        status="PENDING",
    )

    db.add(case)
    db.commit()
    db.refresh(case)

    prioritization = CasePrioritization(
        case_id=case.id,
        merit_score=0.9,
        urgency_score=0.85,
        merit_decision="HIGH_MERIT",
        urgency_priority="CRITICAL",
        final_priority="CRITICAL",
    )

    db.add(prioritization)
    db.commit()

    try:
        response = client.get(
            "/workflow/queue",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200

        data = response.json()

        assert data["total_cases"] >= 1

        queued_case = next(
            item
            for item in data["cases"]
            if item["case_id"] == str(case.id)
        )

        assert queued_case["case_number"] == case.case_number
        assert queued_case["final_priority"] == "CRITICAL"
        assert queued_case["merit_score"] == 0.9
        assert queued_case["urgency_score"] == 0.85
        assert queued_case["queue_score"] > 0
        assert queued_case["rank"] >= 1

    finally:
        db.delete(prioritization)
        db.delete(case)
        db.commit()
        db.close()

        delete_test_user(user_id)


def test_auto_prioritize_case_without_petition():
    from datetime import date
    from backend.app.models.document import Document

    user_id = create_test_judge()
    db = SessionLocal()

    case = Case(
        case_number=f"AUTO-PRIO-{uuid.uuid4()}",
        title="Auto Prioritization Case",
        case_type="CIVIL",
        category="PIL",
        description="Public water supply disruption.",
        filing_date=date.today(),
        status="PENDING",
    )
    db.add(case)
    db.commit()
    db.refresh(case)

    document = Document(
        case_id=case.id,
        filename="report.txt",
        document_type="EVIDENCE",
        content_type="text/plain",
        file_path="/tmp/report.txt",
        extraction_status="COMPLETED",
        extracted_text="Verified report details.",
    )
    db.add(document)
    db.commit()

    try:
        response = client.post(
            f"/prioritization/cases/{case.id}/auto-score",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["case_id"] == str(case.id)
        assert 0.0 <= data["merit_score"] <= 1.0
        assert 0.0 <= data["urgency_score"] <= 1.0
        assert data["final_priority"] in {"CRITICAL", "HIGH", "MODERATE", "LOW"}

        saved = (
            db.query(CasePrioritization)
            .filter(CasePrioritization.case_id == case.id)
            .first()
        )
        assert saved is not None

    finally:
        db.query(CasePrioritization).filter(
            CasePrioritization.case_id == case.id
        ).delete()
        db.query(Document).filter(Document.case_id == case.id).delete()
        db.delete(case)
        db.commit()
        db.close()
        delete_test_user(user_id)


def test_auto_prioritize_case_with_petition():
    from datetime import date
    from backend.app.models.petition import Petition

    user_id = create_test_judge()
    db = SessionLocal()

    case = Case(
        case_number=f"AUTO-PET-PRIO-{uuid.uuid4()}",
        title="Petition Prioritization Case",
        case_type="CIVIL",
        category="GENERAL",
        filing_date=date.today(),
        status="PENDING",
    )
    db.add(case)
    db.commit()
    db.refresh(case)

    petition = Petition(
        case_id=case.id,
        petition_number=f"PET-{uuid.uuid4()}",
        petition_type="WRIT",
        title="Urgent public water petition",
        description="Public drinking water protection.",
        legal_provisions="Article 21",
        legal_grounds="Right to safe drinking water",
        legal_precedents="Subhash Kumar v. State of Bihar",
        factual_statement="Municipal supply contaminated.",
        supporting_documents="Lab test report attached.",
        affected_people_count=5000,
        public_service_impact=True,
        public_safety_impact=True,
        public_resource_environment_impact=True,
    )
    db.add(petition)
    db.commit()

    try:
        response = client.post(
            f"/prioritization/cases/{case.id}/auto-score",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["case_id"] == str(case.id)
        assert data["merit_decision"] == "HIGH_MERIT"
        assert data["final_priority"] in {"CRITICAL", "HIGH"}

    finally:
        db.query(CasePrioritization).filter(
            CasePrioritization.case_id == case.id
        ).delete()
        db.query(Petition).filter(Petition.case_id == case.id).delete()
        db.delete(case)
        db.commit()
        db.close()
        delete_test_user(user_id)


def test_auto_prioritize_case_returns_404_for_missing_case():
    user_id = create_test_judge()

    try:
        response = client.post(
            "/prioritization/cases/00000000-0000-0000-0000-000000000000/auto-score",
            headers=get_auth_headers(user_id),
        )

        assert response.status_code == 404
        assert response.json()["detail"] == "Case not found"

    finally:
        delete_test_user(user_id)
