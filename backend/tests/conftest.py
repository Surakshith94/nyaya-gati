import pytest
from sqlalchemy.orm import Session
import uuid

from backend.app.db.session import SessionLocal
from backend.app.models.case import Case
from backend.app.models.timeline_prediction import TimelinePrediction


@pytest.fixture
def db_session():
    db: Session = SessionLocal()

    try:
        yield db
    finally:
        db.close()


@pytest.fixture
def test_case(db_session):
    case = Case(
        case_number=f"TEST-TIMELINE-{uuid.uuid4().hex[:8]}",
        title="Timeline Test Case",
        case_type="Company Petition IB (IBC)",
        category="IBC",
        description="Test case for timeline prediction API.",
    )

    db_session.add(case)
    db_session.commit()
    db_session.refresh(case)

    yield case

    db_session.query(TimelinePrediction).filter(
        TimelinePrediction.case_id == case.id
    ).delete(synchronize_session=False)

    db_session.delete(case)
    db_session.commit()