from uuid import UUID

from fastapi import HTTPException
from sqlalchemy.orm import Query, Session

from backend.app.models.case import Case
from backend.app.models.user import User
from backend.app.schemas.rbac import UserRole, normalize_role


def accessible_cases_query(db: Session, user: User) -> Query:
    query = db.query(Case)
    role = normalize_role(user.role)

    if role in {
        UserRole.ADMIN,
        UserRole.JUDGE,
        UserRole.CLERK,
        UserRole.REGISTRAR,
    }:
        return query
    if role == UserRole.LAWYER:
        return query.filter(Case.lawyer_id == user.id)
    if role == UserRole.LITIGANT:
        return query.filter(Case.litigant_id == user.id)
    return query.filter(False)


def get_accessible_case(
    db: Session,
    case_id: UUID,
    user: User,
) -> Case | None:
    return accessible_cases_query(db, user).filter(Case.id == case_id).first()


def require_accessible_case(db: Session, case_id: UUID, user: User) -> Case:
    case = get_accessible_case(db, case_id, user)
    if case is None:
        raise HTTPException(status_code=404, detail="Case not found")
    return case


def require_document_case_access(
    db: Session,
    case_id: UUID,
    user: User,
) -> Case:
    if normalize_role(user.role) == UserRole.LITIGANT:
        raise HTTPException(status_code=403, detail="Document access denied")
    return require_accessible_case(db, case_id, user)
