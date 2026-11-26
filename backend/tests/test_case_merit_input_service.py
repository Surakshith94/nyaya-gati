from datetime import date

from backend.app.models.case import Case
from backend.app.models.document import Document
from backend.app.services.case_merit_input_service import CaseMeritInputService


service = CaseMeritInputService()


def test_minimal_civil_case_without_documents():
    case = Case(
        case_number="CIV-001",
        title="Basic Dispute",
        case_type="CIVIL",
        category=None,
        description=None,
        filing_date=None,
    )

    result = service.calculate(case=case, documents=[])

    assert result.legal_relevance == 0.3333
    assert result.factual_clarity == 0.0
    assert result.public_interest == 0.0
    assert result.procedural_completeness == 0.3333


def test_documented_criminal_public_interest_case():
    case = Case(
        case_number="CRM-002",
        title="Public Safety Matter",
        case_type="CRIMINAL",
        category="PUBLIC_SAFETY",
        description="Detailed incident report.",
        filing_date=date(2025, 1, 1),
    )
    document = Document(
        filename="report.pdf",
        document_type="EVIDENCE",
        content_type="application/pdf",
        file_path="/tmp/report.pdf",
        extraction_status="COMPLETED",
        extracted_text="Verified witness statement.",
    )

    result = service.calculate(case=case, documents=[document])

    assert result.legal_relevance == 1.0
    assert result.factual_clarity == 1.0
    assert result.public_interest == 1.0
    assert result.procedural_completeness == 1.0


def test_civil_pil_with_unextracted_document():
    case = Case(
        case_number="PIL-003",
        title="Water Supply Petition",
        case_type="CIVIL",
        category="PIL",
        description="Municipal water issue.",
        filing_date=date(2025, 6, 1),
    )
    document = Document(
        filename="scan.pdf",
        document_type="EVIDENCE",
        content_type="application/pdf",
        file_path="/tmp/scan.pdf",
        extraction_status="PENDING",
        extracted_text=None,
    )

    result = service.calculate(case=case, documents=[document])

    assert result.legal_relevance == 1.0
    assert result.factual_clarity == 0.6667
    assert result.public_interest == 0.5
    assert result.procedural_completeness == 1.0
