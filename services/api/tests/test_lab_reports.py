import uuid
from app.services.biomarker_service import (
    normalize_marker_status,
    extract_lab_report_from_file,
)
from app.routers.reports import correct_lab_result, get_report_detail, delete_lab_report
from app.schemas.lab import LabResultUpdate
from app.core.database import SessionLocal
from app.models.lab import LabReport, LabResult
from app.models.user import User
from datetime import datetime, timezone


def test_biomarker_value_normalization():
    # 1. Normal ferritin
    assert normalize_marker_status(value=65.0, ref_low=20.0, ref_high=200.0) == "normal"
    # 2. Low ferritin
    assert normalize_marker_status(value=14.0, ref_low=20.0, ref_high=200.0) == "low"
    # 3. High ferritin
    assert normalize_marker_status(value=350.0, ref_low=20.0, ref_high=200.0) == "high"
    # 4. Unknown when None
    assert normalize_marker_status(value=None, ref_low=20.0, ref_high=200.0) == "unknown"


import pytest


def test_vision_extraction_output_structure():
    # Real digital PDF containing genuine biomarker measurements (plain or compressed streams)
    digital_pdf_bytes = (
        b"%PDF-1.4\n"
        b"Patient Laboratory Report\n"
        b"Ferritin: 18.5 ng/mL\n"
        b"TSH: 3.85 mIU/L\n"
        b"Vitamin D (25-OH): 22.0 ng/mL\n"
        b"%%EOF"
    )
    res = extract_lab_report_from_file(digital_pdf_bytes, filename="blood_panel.pdf")

    assert len(res.biomarkers) >= 3
    assert any(b.marker_code == "FERRITIN" for b in res.biomarkers)
    assert any(b.marker_code == "TSH" for b in res.biomarkers)
    assert "Modern" in res.modern_perspective or "functional" in res.modern_perspective
    assert "TCM" in res.traditional_tcm_perspective or "Traditional" in res.traditional_tcm_perspective
    assert len(res.questions_for_doctor) >= 2


def test_unreadable_binary_rejected_without_fake_data():
    # Must NEVER fabricate fake blood lab measurements when file lacks extractable markers or Vision API
    with pytest.raises(ValueError):
        extract_lab_report_from_file(b"\x89PNG\r\n\x1a\nBINARY_UNREADABLE_BYTES", filename="blood_panel.png")


def test_manual_biomarker_correction():
    with SessionLocal() as db:
        test_uid = uuid.uuid4()
        user = User(id=test_uid, email="lab_tester@aurahealth.ai", locale="en", created_at=datetime.now(timezone.utc))
        db.add(user)

        report_id = uuid.uuid4()
        rep = LabReport(
            id=report_id,
            user_id=test_uid,
            file_path="/tmp/mock.pdf",
            status="completed",
            raw_extraction={},
            created_at=datetime.now(timezone.utc),
        )
        db.add(rep)

        res_id = uuid.uuid4()
        # Misextracted marker: says 18.0 (low)
        marker = LabResult(
            id=res_id,
            report_id=report_id,
            marker_code="FERRITIN",
            marker_name="Ferritin",
            value=18.0,
            unit="ng/mL",
            ref_low=20.0,
            ref_high=200.0,
            status="low",
            user_corrected=False,
        )
        db.add(marker)
        db.commit()

        # User corrects OCR mistake to 45.0 (normal)
        correction = LabResultUpdate(value=45.0)
        updated_marker = correct_lab_result(
            report_id=report_id,
            result_id=res_id,
            body=correction,
            user_id=test_uid,
            db=db,
        )

        assert float(updated_marker.value) == 45.0
        assert updated_marker.status == "normal"
        assert updated_marker.user_corrected is True

        # Test deletion
        del_res = delete_lab_report(report_id=report_id, user_id=test_uid, db=db)
        assert del_res["status"] == "success"

        # Verify not found
        import pytest
        from fastapi import HTTPException
        with pytest.raises(HTTPException):
            get_report_detail(report_id=report_id, user_id=test_uid, db=db)
