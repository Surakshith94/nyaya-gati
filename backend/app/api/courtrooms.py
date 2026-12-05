import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.auth.permissions import require_permission
from backend.app.db.session import get_db
from backend.app.models.courtroom import Courtroom
from backend.app.models.user import User
from backend.app.schemas.courtroom import (
    CourtroomCreateRequest,
    CourtroomResponse,
    CourtroomUpdateRequest,
)
from backend.app.schemas.rbac import Permission, UserRole, normalize_role

router = APIRouter(prefix="/courtrooms", tags=["Courtrooms"])


@router.post("/", response_model=CourtroomResponse)
def create_courtroom(
    request: CourtroomCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.UPDATE_CASE)
    ),
):
    existing = (
        db.query(Courtroom)
        .filter(Courtroom.name == request.name)
        .first()
    )

    if existing is not None:
        raise HTTPException(
            status_code=409,
            detail="Courtroom with this name already exists",
        )

    courtroom = Courtroom(
        name=request.name,
        court_name=request.court_name,
        capacity=request.capacity,
        status=request.status,
    )

    db.add(courtroom)
    db.commit()
    db.refresh(courtroom)

    return courtroom


@router.get("/", response_model=list[CourtroomResponse])
def list_courtrooms(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_CASES)
    ),
):
    if normalize_role(current_user.role) in {UserRole.LAWYER, UserRole.LITIGANT}:
        raise HTTPException(status_code=403, detail="Courtroom access denied")
    return (
        db.query(Courtroom)
        .order_by(Courtroom.name.asc())
        .all()
    )


@router.get(
    "/{courtroom_id}",
    response_model=CourtroomResponse,
)
def get_courtroom(
    courtroom_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_CASES)
    ),
):
    if normalize_role(current_user.role) in {UserRole.LAWYER, UserRole.LITIGANT}:
        raise HTTPException(status_code=403, detail="Courtroom access denied")
    courtroom = db.get(Courtroom, courtroom_id)

    if courtroom is None:
        raise HTTPException(
            status_code=404,
            detail="Courtroom not found",
        )

    return courtroom


@router.put(
    "/{courtroom_id}",
    response_model=CourtroomResponse,
)
def update_courtroom(
    courtroom_id: uuid.UUID,
    request: CourtroomUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.UPDATE_CASE)
    ),
):
    courtroom = db.get(Courtroom, courtroom_id)

    if courtroom is None:
        raise HTTPException(
            status_code=404,
            detail="Courtroom not found",
        )

    if request.name is not None:
        existing = (
            db.query(Courtroom)
            .filter(
                Courtroom.name == request.name,
                Courtroom.id != courtroom_id,
            )
            .first()
        )

        if existing is not None:
            raise HTTPException(
                status_code=409,
                detail="Courtroom with this name already exists",
            )

        courtroom.name = request.name

    if request.court_name is not None:
        courtroom.court_name = request.court_name

    if request.capacity is not None:
        courtroom.capacity = request.capacity

    if request.status is not None:
        courtroom.status = request.status

    db.commit()
    db.refresh(courtroom)

    return courtroom
