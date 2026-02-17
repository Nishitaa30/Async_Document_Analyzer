import uuid
from pathlib import Path

from app.config import get_settings

settings = get_settings()


def validate_file_extension(filename: str) -> str:
    ext = Path(filename).suffix.lower()
    if ext not in settings.ALLOWED_EXTENSIONS:
        raise ValueError(f"File type {ext} not allowed. Allowed: {settings.ALLOWED_EXTENSIONS}")
    return ext


def generate_stored_filename(original_filename: str) -> str:
    return f"{uuid.uuid4().hex}_{original_filename}"


def get_upload_path(stored_filename: str) -> Path:
    path = Path(settings.UPLOAD_DIR)
    path.mkdir(parents=True, exist_ok=True)
    return path / stored_filename
