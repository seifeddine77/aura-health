import os
import uuid
from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import select

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.lab import LabReport, LabResult
from app.schemas.lab import (
    LabReportResponse,
    LabResultResponse,
    LabResultUpdate,
)
from app.services.user_service import (
    check_user_quotas,
    increment_report_usage,
    get_user_consent_status,
)
from app.services.biomarker_service import (
    extract_lab_report_from_file,
    normalize_marker_status,
)

router = APIRouter(prefix="/v1/reports", tags=["Lab Reports & Biomarkers"])

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "storage", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)
MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB


@router.post("", response_model=LabReportResponse, status_code=status.HTTP_201_CREATED)
async def upload_lab_report(
    file: UploadFile = File(...),
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Upload PDF or photo lab report (max 10MB) and run vision biomarker extraction."""
    # 1. Check health consent
    consents = get_user_consent_status(db, user_id=user_id)
    if not consents.health_data_accepted:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Explicit health data consent must be granted before uploading medical reports.",
        )

    # 2. Quota check (Free tier: 1 report/month, Premium: unlimited)
    quotas = check_user_quotas(db, user_id=user_id)
    if not quotas.can_upload_report:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Monthly lab report quota reached (1 report/month on Free tier). Upgrade to Premium for unlimited analyses.",
        )

    # 3. Read and validate file bytes
    content = await file.read()
    if len(content) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File size exceeds maximum permitted limit of 10 MB.",
        )

    filename = file.filename or f"report_{uuid.uuid4()}.pdf"
    file_id = uuid.uuid4()
    safe_filename = f"{user_id}_{file_id}_{os.path.basename(filename)}"
    storage_path = os.path.join(UPLOAD_DIR, safe_filename)

    with open(storage_path, "wb") as f:
        f.write(content)

    # 4. Run Vision LLM Extraction & Normalization
    extraction_output = extract_lab_report_from_file(content, filename=filename)

    # 5. Persist LabReport Record
    report = LabReport(
        id=file_id,
        user_id=user_id,
        file_path=storage_path,
        report_date=datetime.now(timezone.utc).date(),
        status="completed",
        raw_extraction=extraction_output.model_dump(),
        created_at=datetime.now(timezone.utc),
    )
    db.add(report)
    db.commit()

    # 6. Persist Individual Normalized LabResult rows
    for marker in extraction_output.biomarkers:
        computed_status = normalize_marker_status(marker.value, marker.ref_low, marker.ref_high)
        res = LabResult(
            id=uuid.uuid4(),
            report_id=report.id,
            marker_code=marker.marker_code,
            marker_name=marker.marker_name,
            value=marker.value,
            unit=marker.unit,
            ref_low=marker.ref_low,
            ref_high=marker.ref_high,
            status=computed_status,
            user_corrected=False,
        )
        db.add(res)

    increment_report_usage(db, user_id=user_id)
    db.commit()

    # Reload with results
    stmt = (
        select(LabReport)
        .where(LabReport.id == report.id)
        .options(selectinload(LabReport.results))
    )
    saved_report = db.execute(stmt).scalar_one()
    return LabReportResponse.model_validate(saved_report)


@router.get("", response_model=List[LabReportResponse])
def list_my_reports(
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """List all analyzed lab reports for authenticated user."""
    stmt = (
        select(LabReport)
        .where(LabReport.user_id == user_id)
        .options(selectinload(LabReport.results))
        .order_by(LabReport.created_at.desc())
    )
    reports = db.execute(stmt).scalars().all()
    return [LabReportResponse.model_validate(r) for r in reports]


@router.get("/{report_id}", response_model=LabReportResponse)
def get_report_detail(
    report_id: uuid.UUID,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Retrieve detailed report results table and integrative explanation."""
    stmt = (
        select(LabReport)
        .where(LabReport.id == report_id, LabReport.user_id == user_id)
        .options(selectinload(LabReport.results))
    )
    report = db.execute(stmt).scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Lab report not found.")
    return LabReportResponse.model_validate(report)


@router.patch("/{report_id}/results/{result_id}", response_model=LabResultResponse)
def correct_lab_result(
    report_id: uuid.UUID,
    result_id: uuid.UUID,
    body: LabResultUpdate,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Allow user to manually correct an inaccurate or OCR-misextracted biomarker value."""
    # Verify report ownership
    stmt = select(LabReport).where(LabReport.id == report_id, LabReport.user_id == user_id)
    report = db.execute(stmt).scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Lab report not found.")

    res_stmt = select(LabResult).where(LabResult.id == result_id, LabResult.report_id == report_id)
    result = db.execute(res_stmt).scalar_one_or_none()
    if not result:
        raise HTTPException(status_code=404, detail="Biomarker result not found.")

    # Apply updates
    if body.value is not None:
        result.value = body.value
    if body.unit is not None:
        result.unit = body.unit
    if body.ref_low is not None:
        result.ref_low = body.ref_low
    if body.ref_high is not None:
        result.ref_high = body.ref_high

    # Re-normalize status and mark corrected
    result.status = normalize_marker_status(result.value, result.ref_low, result.ref_high)
    result.user_corrected = True

    db.commit()
    db.refresh(result)
    return LabResultResponse.model_validate(result)


@router.delete("/{report_id}", status_code=status.HTTP_200_OK)
def delete_lab_report(
    report_id: uuid.UUID,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Permanently delete a lab report, its extracted biomarkers, and file from storage."""
    stmt = select(LabReport).where(LabReport.id == report_id, LabReport.user_id == user_id)
    report = db.execute(stmt).scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Lab report not found.")

    # Remove file on disk if exists
    if report.file_path and os.path.exists(report.file_path):
        try:
            os.remove(report.file_path)
        except Exception:
            pass

    db.delete(report)
    db.commit()
    return {"status": "success", "message": "Lab report and results deleted."}
