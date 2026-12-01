import uuid
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload
from pydantic import BaseModel

from app.core.database import get_db
from app.core.config import settings
from app.core.security import get_current_user_id
from app.models.user import User
from app.models.chat import Conversation
from app.models.lab import LabReport
from app.schemas.usage import QuotaStatusResponse, GDPRDataExportResponse
from app.schemas.profile import HealthProfileResponse
from app.schemas.consent import ConsentResponse
from app.schemas.chat import ConversationResponse, MessageResponse
from app.schemas.lab import LabReportResponse, LabResultResponse
from app.services.user_service import (
    check_user_quotas,
    purge_user_account_and_data,
)

router = APIRouter(prefix="/v1/me", tags=["Account & GDPR"])


@router.get("/quotas", response_model=QuotaStatusResponse)
def get_my_quotas(
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Retrieve message and report usage vs free/premium daily and monthly quotas."""
    return check_user_quotas(db, user_id=user_id)


@router.get("/export", response_model=GDPRDataExportResponse)
def export_my_data(
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """GDPR Article 20 Right to Data Portability: export all user health records and history."""
    stmt = (
        select(User)
        .where(User.id == user_id)
        .options(
            selectinload(User.consents),
            selectinload(User.profile),
            selectinload(User.conversations).selectinload(Conversation.messages),
            selectinload(User.lab_reports).selectinload(LabReport.results),
            selectinload(User.checkins),
        )
    )
    result = db.execute(stmt)
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="User account not found."
        )

    # Convert to schema representations
    consents_list = [ConsentResponse.model_validate(c) for c in user.consents]
    profile_data = HealthProfileResponse.model_validate(user.profile) if user.profile else None

    convs = []
    for c in user.conversations:
        conv_dict = {
            "id": c.id,
            "user_id": c.user_id,
            "title": c.title,
            "created_at": c.created_at,
            "updated_at": c.updated_at,
            "messages": [MessageResponse.model_validate(m) for m in c.messages],
        }
        convs.append(ConversationResponse(**conv_dict))

    reports = []
    for r in user.lab_reports:
        rep_dict = {
            "id": r.id,
            "user_id": r.user_id,
            "file_path": r.file_path,
            "report_date": r.report_date,
            "status": r.status,
            "raw_extraction": r.raw_extraction,
            "created_at": r.created_at,
            "results": [LabResultResponse.model_validate(res) for res in r.results],
        }
        reports.append(LabReportResponse(**rep_dict))

    checkins_export = [
        {
            "id": str(ci.id),
            "checkin_date": str(ci.checkin_date),
            "energy_score": ci.energy_score,
            "sleep_score": ci.sleep_score,
            "digestion_score": ci.digestion_score,
            "stress_score": ci.stress_score,
            "symptoms": ci.symptoms or [],
            "notes": ci.notes,
            "tcm_insight": ci.tcm_insight,
            "created_at": ci.created_at.isoformat(),
        }
        for ci in user.checkins
    ]

    return GDPRDataExportResponse(
        user_id=user.id,
        email=user.email,
        full_name=user.full_name,
        locale=user.locale,
        created_at=user.created_at,
        export_timestamp=datetime.now(timezone.utc),
        consents=consents_list,
        health_profile=profile_data,
        conversations=convs,
        lab_reports=reports,
        daily_checkins=checkins_export,
    )


@router.delete("", status_code=status.HTTP_200_OK)
def delete_my_account(
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """GDPR Article 17 Right to Erasure: immediate access revocation and full cascade purge."""
    purge_user_account_and_data(db, user_id=user_id)
    return {
        "status": "success",
        "message": "User account and all associated health records have been permanently deleted.",
    }


class UpgradeDemoRequest(BaseModel):
    plan: str = "yearly"  # 'yearly' or 'monthly'


@router.post("/upgrade-demo", response_model=QuotaStatusResponse)
def activate_demo_subscription(
    body: UpgradeDemoRequest = UpgradeDemoRequest(),
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Activate Premium membership in development/sandbox environment."""
    if settings.is_production or not settings.ALLOW_DEMO_AUTH:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Demo upgrades are disabled in production environment.",
        )

    user = db.execute(select(User).where(User.id == user_id)).scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    days = settings.YEARLY_PLAN_DURATION_DAYS if body.plan == "yearly" else settings.MONTHLY_PLAN_DURATION_DAYS
    user.premium_until = datetime.now(timezone.utc) + timedelta(days=days)
    db.commit()
    return check_user_quotas(db, user_id=user_id)
