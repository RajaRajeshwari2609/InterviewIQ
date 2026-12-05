from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.ai.resume_analysis_service import ResumeAnalysisService
from app.ai.resume_improvement_service import ResumeImprovementService
from app.core.config import get_settings
from app.core.database import get_db
from app.core.dependencies import get_current_user, get_owned_resume
from app.core.rate_limiter import enforce_ai_rate_limit
from app.models import Resume, User
from app.schemas.schemas import ResumeAnalysisFull, ResumeAnalyzeRequest, ResumeOut
from app.services.resume_parser import extract_resume_text

router = APIRouter(prefix="/api/resumes", tags=["Resumes"])


@router.post("/upload", response_model=ResumeOut, status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    target_role: str | None = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    settings = get_settings()
    filename = (file.filename or "").strip()
    lower = filename.lower()
    if not (lower.endswith(".pdf") or lower.endswith(".docx")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file format. Please upload a PDF or DOCX resume.",
        )

    content = await file.read()
    max_bytes = settings.MAX_RESUME_SIZE_MB * 1024 * 1024
    if len(content) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds the {settings.MAX_RESUME_SIZE_MB} MB size limit.",
        )

    try:
        file_type, extracted_text = extract_resume_text(filename, content)
    except Exception as err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Could not parse resume text: {err}",
        ) from err

    if len(extracted_text.strip()) < 20:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not extract readable text from this file. Please ensure it is not an image-only scan.",
        )

    resume = Resume(
        user_id=current_user.id,
        file_name=filename[:255],
        file_type=file_type,
        file_size=len(content),
        extracted_text=extracted_text,
        target_role=target_role.strip() if target_role else None,
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)
    return ResumeOut.model_validate(resume)


@router.get("", response_model=list[ResumeOut])
def list_resumes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id)
        .order_by(Resume.uploaded_at.desc())
        .all()
    )
    return [ResumeOut.model_validate(item) for item in items]


@router.get("/{resume_id}", response_model=ResumeOut)
def get_resume(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = get_owned_resume(resume_id, current_user, db)
    return ResumeOut.model_validate(resume)


@router.post("/{resume_id}/analyze", response_model=ResumeOut)
async def analyze_resume(
    resume_id: int,
    payload: ResumeAnalyzeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = get_owned_resume(resume_id, current_user, db)
    enforce_ai_rate_limit(current_user.id)

    role = (payload.target_role or resume.target_role or current_user.target_role or "Software Developer").strip()

    analysis_svc = ResumeAnalysisService()
    improvement_svc = ResumeImprovementService()

    extracted = await analysis_svc.analyze(resume.extracted_text)
    improvements = await improvement_svc.generate_improvements(extracted, resume.extracted_text, role)

    full = ResumeAnalysisFull(
        **extracted.model_dump(),
        **improvements.model_dump(),
    )

    resume.target_role = role
    resume.quality_score = full.quality_score
    resume.analysis_result = full.model_dump()
    resume.analyzed_at = datetime.now(timezone.utc)

    db.add(resume)
    db.commit()
    db.refresh(resume)
    return ResumeOut.model_validate(resume)


@router.delete("/{resume_id}")
def delete_resume(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = get_owned_resume(resume_id, current_user, db)
    db.delete(resume)
    db.commit()
    return {"message": "Resume deleted successfully."}
