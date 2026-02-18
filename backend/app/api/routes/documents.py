import uuid

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from app.api.deps import get_current_user
from app.config import get_settings
from app.database import get_db
from app.models.document import Document, DocumentStatus
from app.models.user import User
from app.schemas.common import MessageResponse
from app.schemas.document import DocumentDetail, DocumentResponse
from app.utils.file_utils import generate_stored_filename, get_upload_path, validate_file_extension

router = APIRouter(prefix="/documents", tags=["documents"])
settings = get_settings()


@router.post("", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No filename provided")

    try:
        validate_file_extension(file.filename)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))

    content = await file.read()
    if len(content) > settings.MAX_FILE_SIZE_BYTES:
        raise HTTPException(status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, detail="File too large")

    stored_filename = generate_stored_filename(file.filename)
    upload_path = get_upload_path(stored_filename)
    upload_path.write_bytes(content)

    document = Document(
        owner_id=current_user.id,
        original_filename=file.filename,
        stored_path=stored_filename,
        file_size_bytes=len(content),
        status=DocumentStatus.PENDING.value,
    )
    db.add(document)
    await db.flush()
    await db.refresh(document)
    return document


@router.get("", response_model=list[DocumentResponse])
async def list_documents(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Document).where(Document.owner_id == current_user.id).order_by(Document.uploaded_at.desc())
    )
    return result.scalars().all()


@router.get("/{document_id}", response_model=DocumentDetail)
async def get_document(
    document_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Document).options(joinedload(Document.analysis_result)).where(Document.id == document_id)
    )
    document = result.scalar_one_or_none()
    if not document or document.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    return document


@router.post("/{document_id}/process", response_model=MessageResponse)
async def trigger_processing(
    document_id: uuid.UUID,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Document).where(Document.id == document_id))
    document = result.scalar_one_or_none()
    if not document or document.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    if document.status == DocumentStatus.PROCESSING.value:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Document is already being processed")

    document.status = DocumentStatus.PROCESSING.value
    await db.commit()

    from app.worker.tasks import process_document_background

    background_tasks.add_task(process_document_background, str(document.id))

    return MessageResponse(message="Processing started")
