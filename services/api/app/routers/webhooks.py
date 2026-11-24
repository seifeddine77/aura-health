import uuid
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.orm import Session
from sqlalchemy import select
from pydantic import BaseModel

from app.core.database import get_db
from app.core.config import settings
from app.models.user import User

router = APIRouter(prefix="/v1/webhooks", tags=["Webhooks & Subscriptions"])


class RevenueCatEvent(BaseModel):
    id: str
    type: str  # INITIAL_PURCHASE, RENEWAL, CANCELLATION, EXPIRATION
    app_user_id: str
    expiration_at_ms: Optional[int] = None
    product_id: Optional[str] = None
    purchased_at_ms: Optional[int] = None


class RevenueCatWebhookPayload(BaseModel):
    api_version: str = "1.0"
    event: RevenueCatEvent


@router.post("/revenuecat", status_code=status.HTTP_200_OK)
def handle_revenuecat_webhook(
    payload: RevenueCatWebhookPayload,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db),
):
    """Webhook handling subscription purchase, renewal, and expiration events from RevenueCat."""
    # Verify webhook secret if configured in production
    if settings.REVENUECAT_WEBHOOK_SECRET:
        expected = f"Bearer {settings.REVENUECAT_WEBHOOK_SECRET}"
        if authorization != expected:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Unauthorized webhook signature.",
            )

    ev = payload.event
    try:
        user_uuid = uuid.UUID(ev.app_user_id)
    except ValueError:
        return {"status": "ignored", "detail": "Invalid user UUID format."}

    stmt = select(User).where(User.id == user_uuid)
    user = db.execute(stmt).scalar_one_or_none()
    if not user:
        return {"status": "ignored", "detail": "User not found in system."}

    # Handle subscription status changes
    if ev.type in ("INITIAL_PURCHASE", "RENEWAL", "PRODUCT_CHANGE"):
        if ev.expiration_at_ms:
            exp_date = datetime.fromtimestamp(ev.expiration_at_ms / 1000.0, tz=timezone.utc)
            user.premium_until = exp_date
            db.commit()
            return {"status": "success", "event": ev.type, "premium_until": exp_date.isoformat()}

    elif ev.type in ("EXPIRATION", "CANCELLATION"):
        # If expired, nullify or set past date
        now = datetime.now(timezone.utc)
        user.premium_until = now
        db.commit()
        return {"status": "success", "event": ev.type, "premium_until": now.isoformat()}

    return {"status": "processed", "event": ev.type}
