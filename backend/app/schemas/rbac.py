from enum import Enum

from pydantic import BaseModel


class UserRole(str, Enum):
    ADMIN = "ADMIN"
    JUDGE = "JUDGE"
    LAWYER = "LAWYER"
    LITIGANT = "LITIGANT"
    CLERK = "CLERK"
    REGISTRAR = "REGISTRAR"


class RoleResponse(BaseModel):
    role: UserRole

class Permission(str, Enum):
    VIEW_CASES = "VIEW_CASES"
    CREATE_CASE = "CREATE_CASE"
    UPDATE_CASE = "UPDATE_CASE"
    SCORE_CASE = "SCORE_CASE"
    VIEW_TIMELINE = "VIEW_TIMELINE"
    VIEW_EXPLANATION = "VIEW_EXPLANATION"
    MANAGE_USERS = "MANAGE_USERS"
    VIEW_AUDIT_LOGS = "VIEW_AUDIT_LOGS"


ROLE_PERMISSIONS: dict[UserRole, set[Permission]] = {
    UserRole.ADMIN: set(Permission),

    UserRole.JUDGE: {
        Permission.VIEW_CASES,
        Permission.SCORE_CASE,
        Permission.VIEW_TIMELINE,
        Permission.VIEW_EXPLANATION,
        Permission.VIEW_AUDIT_LOGS,
    },
    UserRole.LITIGANT: {
        Permission.VIEW_CASES,
        Permission.VIEW_TIMELINE,
    },
    UserRole.LAWYER: {
        Permission.VIEW_CASES,
        Permission.VIEW_TIMELINE,
        Permission.VIEW_EXPLANATION,
    },

    UserRole.CLERK: {
        Permission.VIEW_CASES,
        Permission.CREATE_CASE,
        Permission.UPDATE_CASE,
        Permission.VIEW_TIMELINE,
    },

    UserRole.REGISTRAR: {
        Permission.VIEW_CASES,
        Permission.CREATE_CASE,
        Permission.UPDATE_CASE,
        Permission.SCORE_CASE,
        Permission.VIEW_TIMELINE,
        Permission.VIEW_EXPLANATION,
        Permission.VIEW_AUDIT_LOGS,
    },
}