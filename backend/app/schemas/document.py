from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class DocumentCreate(BaseModel):
    case_id: UUID
    filename: str = Field(min_length=1, max_length=255)
    document_type: str = Field(min_length=1, max_length=50)
    content_type: str = Field(min_length=1, max_length=100)
    file_path: str = Field(min_length=1, max_length=1000)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    case_id: UUID
    filename: str
    document_type: str
    content_type: str
    file_path: str
    extracted_text: str | None
    extraction_status: str
    created_at: datetime
    updated_at: datetime
