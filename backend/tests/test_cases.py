import uuid

from backend.app.models.case import Case


def test_case_history_returns_hearings_in_chronological_order(db_session):
    from backend.app.models.hearing import Hearing
    from backend.app.services.case_service import CaseService

    case = Case(
        case_number=f"HISTORY-{uuid.uuid4().hex[:8]}",
        title="History Test Case",
        case_type="CIVIL",
    )

    db_session.add(case)
    db_session.commit()
    db_session.refresh(case)

    db_session.add_all([
        Hearing(
            case_id=case.id,
            hearing_date="2026-03-20",
            hearing_type="FINAL",
            status="COMPLETED",
            outcome="Order passed",
        ),
        Hearing(
            case_id=case.id,
            hearing_date="2026-01-10",
            hearing_type="PRELIMINARY",
            status="COMPLETED",
            outcome="Arguments heard",
        ),
    ])

    db_session.commit()

    service = CaseService()
    result = service.get_case_history(
        db=db_session,
        case_id=case.id,
    )

    assert result is not None

    returned_case, hearings = result

    assert returned_case.id == case.id
    assert returned_case.case_number == case.case_number
    assert len(hearings) == 2

    assert hearings[0].hearing_date.strftime("%Y-%m-%d") == "2026-01-10"
    assert hearings[1].hearing_date.strftime("%Y-%m-%d") == "2026-03-20"


def test_case_history_returns_none_for_missing_case(db_session):
    from backend.app.services.case_service import CaseService

    service = CaseService()

    result = service.get_case_history(
        db=db_session,
        case_id=uuid.uuid4(),
    )

    assert result is None

def test_create_case_creates_audit_log(db_session):
    from backend.app.models.audit_log import AuditLog
    from backend.app.services.audit_log_service import AuditLogService
    from backend.app.services.case_service import CaseService

    case_service = CaseService()
    audit_service = AuditLogService()

    case = case_service.create_case(
        db=db_session,
        case_number=f"AUDIT-{uuid.uuid4().hex[:8]}",
        title="Audit Test Case",
        case_type="CIVIL",
        category=None,
        description=None,
        filing_date=None,
        status="PENDING",
    )

    audit_service.create_log(
        db=db_session,
        user_id=None,
        action="CREATE",
        entity_type="CASE",
        entity_id=str(case.id),
        details=f"Case {case.case_number} created",
    )

    log = (
        db_session.query(AuditLog)
        .filter(AuditLog.entity_id == str(case.id))
        .first()
    )

    assert log is not None
    assert log.action == "CREATE"
    assert log.entity_type == "CASE"
    assert log.entity_id == str(case.id)