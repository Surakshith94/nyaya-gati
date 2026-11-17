from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.app.models.document import Document
from backend.app.schemas.document import DocumentCreate


class DocumentService:
    @staticmethod
    def create_document(
        db: Session,
        payload: DocumentCreate,
    ) -> Document:
        document = Document(
            case_id=payload.case_id,
            filename=payload.filename,
            document_type=payload.document_type,
            content_type=payload.content_type,
            file_path=payload.file_path,
            extraction_status="PENDING",
        )

        db.add(document)
        db.commit()
        db.refresh(document)

        return document

    @staticmethod
    def get_document(
        db: Session,
        document_id: UUID,
    ) -> Document | None:
        return db.scalar(
            select(Document).where(Document.id == document_id)
        )

    @staticmethod
    def list_case_documents(
        db: Session,
        case_id: UUID,
    ) -> list[Document]:
        return list(
            db.scalars(
                select(Document)
                .where(Document.case_id == case_id)
                .order_by(Document.created_at.desc())
            ).all()
        )
        
    @staticmethod
    def extract_document_text(
        db: Session,
        document_id: UUID,
    ) -> Document | None:
        document = DocumentService.get_document(db, document_id)

        if document is None:
            return None

        from backend.app.services.document_extraction_service import (
            DocumentExtractionService,
        )

        try:
            document.extracted_text = DocumentExtractionService.extract_text(document)
            document.extraction_status = "COMPLETED"
        except FileNotFoundError:
            document.extraction_status = "FAILED"
            raise
        except ValueError:
            document.extraction_status = "FAILED"
            raise

        db.commit()
        db.refresh(document)

        return document
