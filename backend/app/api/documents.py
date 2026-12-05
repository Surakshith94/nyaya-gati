from pathlib import Path
from uuid import UUID, uuid4

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    UploadFile,
    status,
)
from sqlalchemy.orm import Session

from backend.app.auth.case_access import require_document_case_access
from backend.app.auth.dependencies import get_current_user
from backend.app.db.session import get_db
from backend.app.models.user import User
from backend.app.schemas.document import DocumentCreate, DocumentResponse
from backend.app.services.document_service import DocumentService

router = APIRouter(prefix="/documents", tags=["documents"])


@router.post(
    "",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_document(
    payload: DocumentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_document_case_access(db, payload.case_id, current_user)
    return DocumentService.create_document(db, payload)


@router.get(
    "/{document_id}",
    response_model=DocumentResponse,
)
def get_document(
    document_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    document = DocumentService.get_document(db, document_id)

    if document is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found",
        )

    require_document_case_access(db, document.case_id, current_user)
    return document


@router.get(
    "/case/{case_id}",
    response_model=list[DocumentResponse],
)
def list_case_documents(
    case_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_document_case_access(db, case_id, current_user)
    return DocumentService.list_case_documents(db, case_id)

@router.post(
    "/upload",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_document(
    case_id: UUID = Form(...),
    document_type: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_document_case_access(db, case_id, current_user)
    upload_dir = Path("uploads")
    upload_dir.mkdir(parents=True, exist_ok=True)

    original_name = Path(file.filename or "document").name
    stored_name = f"{uuid4()}_{original_name}"
    file_path = upload_dir / stored_name

    content = await file.read()
    file_path.write_bytes(content)

    payload = DocumentCreate(
        case_id=case_id,
        filename=original_name,
        document_type=document_type,
        content_type=file.content_type or "application/octet-stream",
        file_path=str(file_path),
    )

    return DocumentService.create_document(db, payload)

@router.post(
    "/{document_id}/extract",
    response_model=DocumentResponse,
)
def extract_document_text(
    document_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    stored_document = DocumentService.get_document(db, document_id)
    if stored_document is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found",
        )
    require_document_case_access(db, stored_document.case_id, current_user)

    try:
        document = DocumentService.extract_document_text(db, document_id)
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    if document is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found",
        )

    return document