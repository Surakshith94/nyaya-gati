from pathlib import Path

from backend.app.models.document import Document


class DocumentExtractionService:
    @staticmethod
    def extract_text(document: Document) -> str:
        path = Path(document.file_path)

        if not path.exists():
            raise FileNotFoundError(f"Document file not found: {path}")

        if document.content_type == "text/plain" or path.suffix.lower() == ".txt":
            return path.read_text(encoding="utf-8")

        raise ValueError(
            f"Unsupported document type for text extraction: "
            f"{document.content_type}"
        )
