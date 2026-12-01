import logging
import uuid
from datetime import datetime, date, timezone
from typing import Optional
from sqlalchemy import select, and_, delete, func, update
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.consent import Consent
from app.models.health_profile import HealthProfile
from app.models.usage import UsageCounter, SafetyEvent
from app.models.chat import Conversation, Message
from app.models.lab import LabReport, LabResult
from app.models.checkin import DailyCheckIn
from app.schemas.profile import HealthProfileCreate, HealthProfileUpdate
from app.schemas.consent import ConsentStatusResponse
from app.schemas.usage import QuotaStatusResponse
from app.core.config import settings
from app.services.storage_service import delete_lab_artifact

logger = logging.getLogger("aurahealth.user_service")


def get_or_create_user(
    db: Session, user_id: uuid.UUID, email: str, locale: str = "en"
) -> User:
    """Retrieve an existing user or create their initial user row upon Supabase login."""
    stmt = select(User).where(User.id == user_id)
    result = db.execute(stmt)
    user = result.scalar_one_or_none()
    if not user:
        user = User(
            id=user_id,
            email=email,
            locale=locale,
            created_at=datetime.now(timezone.utc),
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


def record_user_consent(
    db: Session,
    user_id: uuid.UUID,
    consent_type: str,
    version: Optional[str] = None,
) -> Consent:
    """Record an immutable timestamped consent for disclaimer, health_data, or tos."""
    consent = Consent(
        id=uuid.uuid4(),
        user_id=user_id,
        type=consent_type,
        version=version or settings.CURRENT_POLICY_VERSION,
        accepted_at=datetime.now(timezone.utc),
    )
    db.add(consent)
    db.commit()
    db.refresh(consent)
    return consent


def get_user_consent_status(
    db: Session, user_id: uuid.UUID
) -> ConsentStatusResponse:
    """Check whether mandatory disclaimers and health data consents have been accepted."""
    stmt = select(Consent).where(Consent.user_id == user_id)
    result = db.execute(stmt)
    consents = result.scalars().all()

    accepted_types = {c.type for c in consents}
    disclaimer_accepted = "disclaimer" in accepted_types
    health_data_accepted = "health_data" in accepted_types
    tos_accepted = "tos" in accepted_types

    # Acceptance criteria F1: chat is unavailable until the disclaimer and consent are accepted
    can_access_chat = disclaimer_accepted and health_data_accepted

    return ConsentStatusResponse(
        disclaimer_accepted=disclaimer_accepted,
        health_data_accepted=health_data_accepted,
        tos_accepted=tos_accepted,
        can_access_chat=can_access_chat,
    )


def get_health_profile(
    db: Session, user_id: uuid.UUID
) -> Optional[HealthProfile]:
    stmt = select(HealthProfile).where(HealthProfile.user_id == user_id)
    result = db.execute(stmt)
    return result.scalar_one_or_none()


def upsert_health_profile(
    db: Session, user_id: uuid.UUID, profile_data: HealthProfileCreate
) -> HealthProfile:
    """Create or replace health profile."""
    profile = get_health_profile(db, user_id)
    if not profile:
        profile = HealthProfile(
            user_id=user_id,
            first_name=profile_data.first_name,
            birth_date=profile_data.birth_date,
            sex=profile_data.sex,
            height_cm=profile_data.height_cm,
            weight_kg=profile_data.weight_kg,
            pregnant=profile_data.pregnant,
            conditions=profile_data.conditions,
            allergies=profile_data.allergies,
            medications=profile_data.medications,
            lifestyle=profile_data.lifestyle,
            goals=profile_data.goals,
        )
        db.add(profile)
    else:
        profile.first_name = profile_data.first_name
        profile.birth_date = profile_data.birth_date
        profile.sex = profile_data.sex
        profile.height_cm = profile_data.height_cm
        profile.weight_kg = profile_data.weight_kg
        profile.pregnant = profile_data.pregnant
        profile.conditions = profile_data.conditions
        profile.allergies = profile_data.allergies
        profile.medications = profile_data.medications
        profile.lifestyle = profile_data.lifestyle
        profile.goals = profile_data.goals

    db.commit()
    db.refresh(profile)
    return profile


def update_health_profile(
    db: Session, user_id: uuid.UUID, update_data: HealthProfileUpdate
) -> Optional[HealthProfile]:
    profile = get_health_profile(db, user_id)
    if not profile:
        return None

    data_dict = update_data.model_dump(exclude_unset=True)
    for field, val in data_dict.items():
        setattr(profile, field, val)

    db.commit()
    db.refresh(profile)
    return profile


def get_or_create_daily_usage(
    db: Session, user_id: uuid.UUID
) -> UsageCounter:
    today = date.today()
    stmt = select(UsageCounter).where(
        and_(UsageCounter.user_id == user_id, UsageCounter.day == today)
    )
    result = db.execute(stmt)
    counter = result.scalar_one_or_none()
    if not counter:
        counter = UsageCounter(
            user_id=user_id,
            day=today,
            messages_count=0,
            reports_count=0,
        )
        db.add(counter)
        db.commit()
        db.refresh(counter)
    return counter


def check_user_quotas(
    db: Session, user_id: uuid.UUID
) -> QuotaStatusResponse:
    """Enforce daily message and monthly lab report quotas based on premium tier."""
    stmt = select(User).where(User.id == user_id)
    result = db.execute(stmt)
    user = result.scalar_one_or_none()
    is_premium = user.is_premium if user else False

    today = date.today()
    daily_stmt = select(UsageCounter).where(
        and_(UsageCounter.user_id == user_id, UsageCounter.day == today)
    )
    daily_counter = db.execute(daily_stmt).scalar_one_or_none()
    messages_used = daily_counter.messages_count if daily_counter else 0

    month_start = today.replace(day=1)
    monthly_reports_stmt = select(func.coalesce(func.sum(UsageCounter.reports_count), 0)).where(
        and_(
            UsageCounter.user_id == user_id,
            UsageCounter.day >= month_start,
            UsageCounter.day <= today,
        )
    )
    reports_used = int(db.execute(monthly_reports_stmt).scalar_one() or 0)

    if is_premium:
        messages_limit = settings.PREMIUM_QUOTA_CEILING
        reports_limit = settings.PREMIUM_QUOTA_CEILING
        can_send_message = True
        can_upload_report = True
    else:
        messages_limit = settings.FREE_MESSAGES_PER_DAY
        reports_limit = settings.FREE_REPORTS_PER_MONTH
        can_send_message = messages_used < messages_limit
        can_upload_report = reports_used < reports_limit

    return QuotaStatusResponse(
        is_premium=is_premium,
        messages_used_today=messages_used,
        messages_limit_today=messages_limit,
        messages_remaining_today=max(0, messages_limit - messages_used),
        reports_used_this_month=reports_used,
        reports_limit_this_month=reports_limit,
        reports_remaining_this_month=max(0, reports_limit - reports_used),
        can_send_message=can_send_message,
        can_upload_report=can_upload_report,
    )


def increment_message_usage(
    db: Session, user_id: uuid.UUID
) -> None:
    counter = get_or_create_daily_usage(db, user_id)
    counter.messages_count += 1
    db.commit()


def increment_report_usage(
    db: Session, user_id: uuid.UUID
) -> None:
    counter = get_or_create_daily_usage(db, user_id)
    counter.reports_count += 1
    db.commit()


def record_safety_event(
    db: Session, event_type: str, user_id: Optional[uuid.UUID] = None
) -> None:
    """Record an anonymized trigger event without conversation content."""
    event = SafetyEvent(
        id=uuid.uuid4(),
        user_id=user_id,
        type=event_type,
        created_at=datetime.now(timezone.utc),
    )
    db.add(event)
    db.commit()


def purge_user_account_and_data(
    db: Session, user_id: uuid.UUID
) -> bool:
    """GDPR Art. 17 right to erasure: remove uploaded files and cascade delete all health data."""
    report_rows = db.execute(
        select(LabReport.id, LabReport.file_path).where(LabReport.user_id == user_id)
    ).all()
    report_ids = [r[0] for r in report_rows]

    for _, fpath in report_rows:
        delete_lab_artifact(fpath)

    conv_ids = db.execute(
        select(Conversation.id).where(Conversation.user_id == user_id)
    ).scalars().all()

    if conv_ids:
        db.execute(delete(Message).where(Message.conversation_id.in_(conv_ids)))
    if report_ids:
        db.execute(delete(LabResult).where(LabResult.report_id.in_(report_ids)))

    # Anonymize safety telemetry user link instead of retaining PII linkage
    db.execute(update(SafetyEvent).where(SafetyEvent.user_id == user_id).values(user_id=None))

    db.execute(delete(HealthProfile).where(HealthProfile.user_id == user_id))
    db.execute(delete(Consent).where(Consent.user_id == user_id))
    db.execute(delete(Conversation).where(Conversation.user_id == user_id))
    db.execute(delete(LabReport).where(LabReport.user_id == user_id))
    db.execute(delete(DailyCheckIn).where(DailyCheckIn.user_id == user_id))
    db.execute(delete(UsageCounter).where(UsageCounter.user_id == user_id))
    db.execute(delete(User).where(User.id == user_id))
    db.commit()
    return True
