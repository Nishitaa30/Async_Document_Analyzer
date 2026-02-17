import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.schemas.analysis_result import AnalysisResultResponse


class DocumentResponse(BaseModel):
    id: uuid.UUID
    original_filename: str
    file_size_bytes: int
    status: str
    uploaded_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DocumentDetail(DocumentResponse):
    analysis_result: AnalysisResultResponse | None = None
