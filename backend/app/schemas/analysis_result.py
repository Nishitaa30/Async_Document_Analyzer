import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class AnalysisResultResponse(BaseModel):
    id: uuid.UUID
    word_count: int | None
    char_count: int | None
    top_words: dict | None
    extracted_text: str | None
    processed_at: datetime | None

    model_config = ConfigDict(from_attributes=True)
