import logging
import os
import uuid
from datetime import datetime, timezone
from typing import List, Union, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session, selectinload
from sqlalchemy.orm.attributes import flag_modified
from sqlalchemy import select

from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.lab import LabReport, LabResult
from app.models.user import User
from app.schemas.lab import (
    LabReportResponse,
    LabResultResponse,
    LabResultUpdate,
    ManualLabReportCreate,
)
from app.services.user_service import (
    check_user_quotas,
    increment_report_usage,
    get_user_consent_status,
    get_health_profile,
)
from app.services.biomarker_service import (
    extract_lab_report_from_file,
    normalize_marker_status,
    create_manual_lab_extraction,
    get_functional_bounds,
    summarize_biomarker_status,
)

from app.services.storage_service import store_lab_artifact, delete_lab_artifact

logger = logging.getLogger("aurahealth.reports")
router = APIRouter(prefix="/v1/reports", tags=["Lab Reports & Biomarkers"])

ALLOWED_UPLOAD_EXTENSIONS = {".pdf", ".txt", ".csv", ".png", ".jpg", ".jpeg", ".webp"}


def _get_user_locale(db: Session, user_id: uuid.UUID) -> str:
    user = db.execute(select(User).where(User.id == user_id)).scalar_one_or_none()
    return (user.locale if user else "en") or "en"


def _enrich_report_response(report_obj: Any) -> LabReportResponse:
    """Attach functional optimal ranges from registry onto serialized LabResult objects."""
    resp = LabReportResponse.model_validate(report_obj)
    for res in resp.results:
        fl, fh = get_functional_bounds(res.marker_code)
        if res.functional_low is None:
            res.functional_low = fl
        if res.functional_high is None:
            res.functional_high = fh
    return resp


@router.post("", response_model=LabReportResponse, status_code=status.HTTP_201_CREATED)
async def upload_lab_report(
    file: UploadFile = File(...),
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Upload PDF, image, CSV, or text lab report (max configured size) and run biomarker extraction."""
    consents = get_user_consent_status(db, user_id=user_id)
    if not consents.health_data_accepted:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Explicit health data consent must be granted before uploading medical reports.",
        )

    quotas = check_user_quotas(db, user_id=user_id)
    if not quotas.can_upload_report:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Monthly lab report quota reached ({quotas.reports_limit_this_month} report/month on Free tier). Upgrade to Premium for unlimited analyses.",
        )

    content = await file.read()
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(content) > settings.max_upload_file_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File size exceeds maximum permitted limit of {settings.MAX_UPLOAD_FILE_SIZE_MB} MB.",
        )

    filename = file.filename or f"report_{uuid.uuid4()}.pdf"
    ext = os.path.splitext(filename)[1].lower()
    if ext and ext not in ALLOWED_UPLOAD_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file type. Upload PDF, CSV, TXT, PNG, JPG, or WEBP.",
        )

    profile = get_health_profile(db, user_id=user_id)
    user_sex = profile.sex if profile else "all"
    user_locale = _get_user_locale(db, user_id)

    try:
        extraction_output = extract_lab_report_from_file(
            content, filename=filename, user_sex=user_sex, locale=user_locale
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        )

    file_id = uuid.uuid4()
    storage_path = store_lab_artifact(
        user_id=user_id,
        file_id=file_id,
        filename=filename,
        content=content,
        content_type=getattr(file, "content_type", None),
    )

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

    stmt = (
        select(LabReport)
        .where(LabReport.id == report.id)
        .options(selectinload(LabReport.results))
    )
    saved_report = db.execute(stmt).scalar_one()
    return _enrich_report_response(saved_report)


@router.post("/manual", response_model=LabReportResponse, status_code=status.HTTP_201_CREATED)
def create_manual_report(
    body: ManualLabReportCreate,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Create and normalize a lab panel directly from manual biomarker entries or pasted text."""
    consents = get_user_consent_status(db, user_id=user_id)
    if not consents.health_data_accepted:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Explicit health data consent must be granted before saving lab markers.",
        )

    quotas = check_user_quotas(db, user_id=user_id)
    if not quotas.can_upload_report:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Monthly lab report quota reached ({quotas.reports_limit_this_month} report/month on Free tier). Upgrade to Premium for unlimited analyses.",
        )

    profile = get_health_profile(db, user_id=user_id)
    user_sex = profile.sex if profile else "all"
    user_locale = _get_user_locale(db, user_id)

    try:
        extraction_output = create_manual_lab_extraction(
            markers=body.markers,
            raw_text=body.raw_text,
            user_sex=user_sex,
            panel_name=body.panel_name or "Manual Lab Entry",
            locale=user_locale,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        )

    rep_date = body.report_date or datetime.now(timezone.utc).date()
    report = LabReport(
        id=uuid.uuid4(),
        user_id=user_id,
        file_path=f"manual://{body.panel_name or 'Manual Entry'}",
        report_date=rep_date,
        status="completed",
        raw_extraction=extraction_output.model_dump(),
        created_at=datetime.now(timezone.utc),
    )
    db.add(report)
    db.commit()

    for marker in extraction_output.biomarkers:
        computed_status = normalize_marker_status(marker.value, marker.ref_low, marker.ref_high)
        db.add(
            LabResult(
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
        )
    increment_report_usage(db, user_id=user_id)
    db.commit()

    stmt = (
        select(LabReport)
        .where(LabReport.id == report.id)
        .options(selectinload(LabReport.results))
    )
    saved_report = db.execute(stmt).scalar_one()
    return _enrich_report_response(saved_report)


@router.get("/trends")
def get_biomarker_trends(
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Aggregate longitudinal biomarker trajectories strictly from authenticated user's saved lab reports."""
    stmt = (
        select(LabReport)
        .where(LabReport.user_id == user_id)
        .options(selectinload(LabReport.results))
        .order_by(LabReport.report_date.asc(), LabReport.created_at.asc())
    )
    reports = db.execute(stmt).scalars().all()

    trends: Dict[str, Dict[str, Any]] = {}
    for rep in reports:
        date_str = str(rep.report_date or rep.created_at.date())
        for res in rep.results:
            if res.value is None:
                continue
            code = res.marker_code
            if code not in trends:
                fl, fh = get_functional_bounds(code)
                trends[code] = {
                    "marker_code": code,
                    "marker_name": res.marker_name,
                    "unit": res.unit,
                    "functional_low": fl,
                    "functional_high": fh,
                    "points": [],
                }
            trends[code]["points"].append({"date": date_str, "value": float(res.value), "status": res.status})

    return {"markers": list(trends.values())}


@router.get("", response_model=List[LabReportResponse])
def list_my_reports(
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """List all analyzed lab reports belonging to the authenticated user."""
    stmt = (
        select(LabReport)
        .where(LabReport.user_id == user_id)
        .options(selectinload(LabReport.results))
        .order_by(LabReport.created_at.desc())
    )
    reports = db.execute(stmt).scalars().all()
    return [_enrich_report_response(r) for r in reports]


@router.get("/{report_id}", response_model=LabReportResponse)
def get_report_detail(
    report_id: Union[uuid.UUID, str],
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Retrieve detailed report results table and integrative explanation."""
    if isinstance(report_id, uuid.UUID):
        report_uuid = report_id
    else:
        try:
            report_uuid = uuid.UUID(str(report_id))
        except ValueError:
            raise HTTPException(status_code=404, detail="Lab report not found.")

    stmt = (
        select(LabReport)
        .where(LabReport.id == report_uuid, LabReport.user_id == user_id)
        .options(selectinload(LabReport.results))
    )
    report = db.execute(stmt).scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Lab report not found.")
    return _enrich_report_response(report)


@router.patch("/{report_id}/results/{result_id}", response_model=LabResultResponse)
def correct_lab_result(
    report_id: Union[uuid.UUID, str],
    result_id: Union[uuid.UUID, str],
    body: LabResultUpdate,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Allow user to manually calibrate a biomarker measurement or reference interval."""
    report_uuid = report_id if isinstance(report_id, uuid.UUID) else None
    result_uuid = result_id if isinstance(result_id, uuid.UUID) else None

    if report_uuid is None:
        try:
            report_uuid = uuid.UUID(str(report_id))
        except ValueError:
            raise HTTPException(status_code=404, detail="Biomarker result not found.")

    if result_uuid is None:
        try:
            result_uuid = uuid.UUID(str(result_id))
        except ValueError:
            raise HTTPException(status_code=404, detail="Biomarker result not found.")

    stmt = select(LabReport).where(LabReport.id == report_uuid, LabReport.user_id == user_id)
    report = db.execute(stmt).scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Lab report not found.")

    res_stmt = select(LabResult).where(LabResult.id == result_uuid, LabResult.report_id == report_uuid)
    result = db.execute(res_stmt).scalar_one_or_none()
    if not result:
        raise HTTPException(status_code=404, detail="Biomarker result not found.")

    if body.value is not None:
        result.value = body.value
    if body.unit is not None:
        result.unit = body.unit
    if body.ref_low is not None:
        result.ref_low = body.ref_low
    if body.ref_high is not None:
        result.ref_high = body.ref_high

    result.status = normalize_marker_status(result.value, result.ref_low, result.ref_high)
    result.user_corrected = True
    db.flush()

    all_results = db.execute(
        select(LabResult).where(LabResult.report_id == report_uuid)
    ).scalars().all()
    if isinstance(report.raw_extraction, dict):
        user_locale = _get_user_locale(db, user_id)
        updated_raw = dict(report.raw_extraction)
        updated_raw["summary_plain_language"] = summarize_biomarker_status(
            list(all_results), locale=user_locale
        )
        report.raw_extraction = updated_raw
        flag_modified(report, "raw_extraction")

    db.commit()
    db.refresh(result)
    enriched = LabResultResponse.model_validate(result)
    fl, fh = get_functional_bounds(enriched.marker_code)
    enriched.functional_low = fl
    enriched.functional_high = fh
    return enriched


@router.delete("/{report_id}", status_code=status.HTTP_200_OK)
def delete_lab_report(
    report_id: Union[uuid.UUID, str],
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Permanently delete a lab report, its extracted biomarkers, and uploaded file."""
    if isinstance(report_id, uuid.UUID):
        report_uuid = report_id
    else:
        try:
            report_uuid = uuid.UUID(str(report_id))
        except ValueError:
            raise HTTPException(status_code=404, detail="Lab report not found.")

    stmt = select(LabReport).where(LabReport.id == report_uuid, LabReport.user_id == user_id)
    report = db.execute(stmt).scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Lab report not found.")

    delete_lab_artifact(report.file_path)

    db.delete(report)
    db.commit()
    return {"status": "success", "message": "Lab report and results deleted."}
