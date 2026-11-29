import os
import uuid
from datetime import datetime, timezone
from typing import List, Union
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


DEMO_REPORTS_STORE = {
    "demo-report-id": {
        "id": "demo-report-id",
        "user_id": "777068de-d292-4647-8061-713fe2ccbef2",
        "file_path": "/storage/uploads/demo_fatigue_panel.pdf",
        "report_date": "2026-11-20",
        "status": "completed",
        "raw_extraction": {
            "summary_plain_language": "Your lab panel indicates depleted iron reserves (Ferritin 18.5 ng/mL) and suboptimal Vitamin D (22 ng/mL) with healthy low inflammation.",
            "modern_perspective": "Depleted ferritin directly impairs tissue oxygenation and thyroid enzyme activity. Optimal functional ferritin levels are generally targeted between 50–90 ng/mL.",
            "traditional_tcm_perspective": "In TCM, low ferritin signifies Spleen Qi and Blood deficiency. The Spleen is viewed as the manufacturer of Blood; warming, cooked, nutrient-rich foods nourish this vital process.",
            "suggested_follow_up": [
                "Discuss iron bisglycinate with Vitamin C with your physician.",
                "Include organic bone broths, lentils, and dark leafy greens.",
                "Retest ferritin and iron saturation in 8 to 12 weeks."
            ],
            "questions_for_doctor": [
                "Does my ferritin level explain my fatigue, and should I start iron supplementation?",
                "What target Vitamin D level should we aim for over the next 3 months?"
            ]
        },
        "results": [
            {
                "id": "1",
                "report_id": "demo-report-id",
                "marker_code": "FERRITIN",
                "marker_name": "Ferritin",
                "value": 18.5,
                "unit": "ng/mL",
                "ref_low": 20.0,
                "ref_high": 200.0,
                "status": "low",
                "user_corrected": False
            },
            {
                "id": "2",
                "report_id": "demo-report-id",
                "marker_code": "TSH",
                "marker_name": "Thyroid Stimulating Hormone",
                "value": 3.85,
                "unit": "mIU/L",
                "ref_low": 0.45,
                "ref_high": 4.5,
                "status": "normal",
                "user_corrected": False
            },
            {
                "id": "3",
                "report_id": "demo-report-id",
                "marker_code": "VIT_D_25OH",
                "marker_name": "Vitamin D (25-OH)",
                "value": 22.0,
                "unit": "ng/mL",
                "ref_low": 30.0,
                "ref_high": 100.0,
                "status": "low",
                "user_corrected": False
            },
            {
                "id": "4",
                "report_id": "demo-report-id",
                "marker_code": "CRP_HS",
                "marker_name": "hs-CRP (Inflammation)",
                "value": 0.8,
                "unit": "mg/L",
                "ref_low": 0.0,
                "ref_high": 3.0,
                "status": "normal",
                "user_corrected": False
            }
        ],
        "created_at": datetime.now(timezone.utc)
    },
    "demo-lipid-panel": {
        "id": "demo-lipid-panel",
        "user_id": "777068de-d292-4647-8061-713fe2ccbef2",
        "file_path": "/storage/uploads/demo_lipid_panel.pdf",
        "report_date": "2026-10-14",
        "status": "completed",
        "raw_extraction": {
            "summary_plain_language": "Mild elevation in Total Cholesterol (215 mg/dL) with favorable protective HDL and minimal systemic vascular inflammation.",
            "modern_perspective": "A lipid panel with normal triglycerides and high-sensitivity CRP indicates favorable metabolic flexibility despite slightly elevated circulating total sterols.",
            "traditional_tcm_perspective": "In TCM, blood lipid buildup reflects Damp-Phlegm accumulation and sluggish Liver Qi circulation. Acrid foods and cardiovascular walking dispel internal dampness.",
            "suggested_follow_up": [
                "Track Apolipoprotein B (ApoB) and fasting insulin for advanced cardiovascular stratification.",
                "Incorporate soluble oat beta-glucan and extra virgin olive oil."
            ],
            "questions_for_doctor": [
                "Is my ApoB level optimal given my HDL and triglyceride profile?"
            ]
        },
        "results": [
            {
                "id": "1",
                "report_id": "demo-lipid-panel",
                "marker_code": "CHOL_TOTAL",
                "marker_name": "Total Cholesterol",
                "value": 215.0,
                "unit": "mg/dL",
                "ref_low": 125.0,
                "ref_high": 200.0,
                "status": "high",
                "user_corrected": False
            },
            {
                "id": "2",
                "report_id": "demo-lipid-panel",
                "marker_code": "CHOL_HDL",
                "marker_name": "HDL (Good Cholesterol)",
                "value": 58.0,
                "unit": "mg/dL",
                "ref_low": 40.0,
                "ref_high": 90.0,
                "status": "normal",
                "user_corrected": False
            }
        ],
        "created_at": datetime.now(timezone.utc)
    }
}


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
        if str(report_id) in DEMO_REPORTS_STORE:
            return LabReportResponse(**DEMO_REPORTS_STORE[str(report_id)])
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
    return LabReportResponse.model_validate(report)


@router.patch("/{report_id}/results/{result_id}", response_model=LabResultResponse)
def correct_lab_result(
    report_id: Union[uuid.UUID, str],
    result_id: Union[uuid.UUID, str],
    body: LabResultUpdate,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Allow user to manually correct an inaccurate or OCR-misextracted biomarker value."""
    # Handle demo correction
    if not isinstance(report_id, uuid.UUID) and str(report_id) in DEMO_REPORTS_STORE:
        demo_report = DEMO_REPORTS_STORE[str(report_id)]
        for res in demo_report["results"]:
            if str(res["id"]) == str(result_id):
                if body.value is not None:
                    res["value"] = body.value
                if body.unit is not None:
                    res["unit"] = body.unit
                res["status"] = normalize_marker_status(res["value"], res["ref_low"], res["ref_high"])
                res["user_corrected"] = True
                return LabResultResponse(**res)
        raise HTTPException(status_code=404, detail="Biomarker result not found.")

    if isinstance(report_id, uuid.UUID):
        report_uuid = report_id
    else:
        try:
            report_uuid = uuid.UUID(str(report_id))
        except ValueError:
            raise HTTPException(status_code=404, detail="Biomarker result not found.")

    if isinstance(result_id, uuid.UUID):
        result_uuid = result_id
    else:
        try:
            result_uuid = uuid.UUID(str(result_id))
        except ValueError:
            raise HTTPException(status_code=404, detail="Biomarker result not found.")

    # Verify report ownership
    stmt = select(LabReport).where(LabReport.id == report_uuid, LabReport.user_id == user_id)
    report = db.execute(stmt).scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Lab report not found.")

    res_stmt = select(LabResult).where(LabResult.id == result_uuid, LabResult.report_id == report_uuid)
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
    report_id: Union[uuid.UUID, str],
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Permanently delete a lab report, its extracted biomarkers, and file from storage."""
    if not isinstance(report_id, uuid.UUID) and str(report_id) in DEMO_REPORTS_STORE:
        return {"status": "deleted", "id": str(report_id)}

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

    # Remove file on disk if exists
    if report.file_path and os.path.exists(report.file_path):
        try:
            os.remove(report.file_path)
        except Exception:
            pass

    db.delete(report)
    db.commit()
    return {"status": "success", "message": "Lab report and results deleted."}
