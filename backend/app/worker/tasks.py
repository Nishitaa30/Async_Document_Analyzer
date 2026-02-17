import re
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

from app.config import get_settings
from app.database import get_sync_db
from app.models.analysis_result import AnalysisResult
from app.models.document import Document, DocumentStatus
from app.utils.text_extractors import extract_text_from_docx, extract_text_from_pdf, extract_text_from_txt

settings = get_settings()


def process_document_background(document_id: str):
    """
    Background task that runs in a thread pool (via FastAPI BackgroundTasks).
    No Celery or Redis needed.
    """
    with get_sync_db() as db:
        doc = db.query(Document).filter(Document.id == document_id).first()
        if not doc:
            return

        try:
            file_path = Path(settings.UPLOAD_DIR) / doc.stored_path
            extension = Path(doc.original_filename).suffix.lower()

            if extension == ".txt":
                text = extract_text_from_txt(file_path)
            elif extension == ".pdf":
                text = extract_text_from_pdf(file_path)
            elif extension == ".docx":
                text = extract_text_from_docx(file_path)
            else:
                raise ValueError(f"Unsupported file type: {extension}")

            words = re.findall(r"\b\w+\b", text.lower())
            word_count = len(words)
            char_count = len(text)
            top_words = dict(Counter(words).most_common(10))

            existing = db.query(AnalysisResult).filter(AnalysisResult.document_id == doc.id).first()
            if existing:
                existing.word_count = word_count
                existing.char_count = char_count
                existing.top_words = top_words
                existing.extracted_text = text
                existing.processed_at = datetime.now(timezone.utc)
            else:
                result = AnalysisResult(
                    document_id=doc.id,
                    word_count=word_count,
                    char_count=char_count,
                    top_words=top_words,
                    extracted_text=text,
                    processed_at=datetime.now(timezone.utc),
                )
                db.add(result)

            doc.status = DocumentStatus.COMPLETED.value
            db.commit()

        except Exception:
            db.rollback()
            doc_retry = db.query(Document).filter(Document.id == document_id).first()
            if doc_retry:
                doc_retry.status = DocumentStatus.FAILED.value
                db.commit()
