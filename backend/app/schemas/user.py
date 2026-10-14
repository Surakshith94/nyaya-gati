from pydantic import BaseModel, Field

from backend.app.schemas.rbac import UserRole


class UserCreateRequest(BaseModel):
    username: str = Field(min_length=3, max_length=100)
    password: str = Field(min_length=8, max_length=128)
    role: UserRole


class UserResponse(BaseModel):
    id: str
    username: str
    role: UserRole
    is_active: bool