from sqlalchemy.orm import Session

from backend.app.auth.password import hash_password
from backend.app.models.user import User
from backend.app.schemas.rbac import UserRole


class UserService:
    def create_user(
        self,
        db: Session,
        username: str,
        password: str,
        role: UserRole,
    ) -> User:
        user = User(
            username=username,
            password_hash=hash_password(password),
            role=role.value,
            is_active=True,
        )

        db.add(user)
        db.commit()
        db.refresh(user)

        return user


    def list_users(self, db: Session) -> list[User]:
        return (
            db.query(User)
            .order_by(User.username.asc())
            .all()
        )