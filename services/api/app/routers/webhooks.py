import hashlib
import hmac
import json
import time
import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Header, Request, status
from sqlalchemy.orm import Session
from sqlalchemy import select
from pydantic import BaseModel

from app.core.database import get_db
from app.core.config import settings
from app.models.user import User

router = APIRouter(prefix="/v1/webhooks", tags=["Webhooks & Subscriptions"])


def verify_stripe_signature(payload_bytes: bytes, sig_header: str, secret: str) -> bool:
    """Verify Stripe v1 HMAC-SHA256 webhook signature and replay-window timestamp."""
    if not sig_header or not secret:
        return False

    parts = {}
    v1_sigs = []
    for chunk in sig_header.split(","):
        if "=" in chunk:
            k, v = chunk.split("=", 1)
            k = k.strip()
            v = v.strip()
            if k == "v1":
                v1_sigs.append(v)
            else:
                parts[k] = v

    if "t" not in parts or not v1_sigs:
        return False

    try:
        ts = int(parts["t"])
    except ValueError:
        return False

    if abs(time.time() - ts) > settings.STRIPE_WEBHOOK_TOLERANCE_SECONDS:
        return False

    signed_payload = f"{ts}.{payload_bytes.decode('utf-8', errors='strict')}".encode("utf-8")
    expected_sig = hmac.new(secret.encode("utf-8"), signed_payload, hashlib.sha256).hexdigest()
    return any(hmac.compare_digest(expected_sig, candidate) for candidate in v1_sigs)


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
    if settings.is_production and not settings.REVENUECAT_WEBHOOK_SECRET:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="RevenueCat webhook secret is not configured.",
        )

    # Verify webhook secret if configured
    if settings.REVENUECAT_WEBHOOK_SECRET:
        expected = f"Bearer {settings.REVENUECAT_WEBHOOK_SECRET}"
        if not hmac.compare_digest(authorization or "", expected):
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


@router.post("/stripe", status_code=status.HTTP_200_OK)
async def handle_stripe_webhook(
    request: Request,
    stripe_signature: Optional[str] = Header(None, alias="Stripe-Signature"),
    db: Session = Depends(get_db),
):
    """Handle Stripe checkout/subscription lifecycle events with verified HMAC signatures."""
    raw_body = await request.body()
    if not settings.STRIPE_WEBHOOK_SECRET:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Stripe webhook secret is not configured.",
        )

    if not verify_stripe_signature(raw_body, stripe_signature or "", settings.STRIPE_WEBHOOK_SECRET):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Stripe webhook signature.",
        )

    try:
        event = json.loads(raw_body.decode("utf-8"))
    except ValueError:
        raise HTTPException(status_code=400, detail="Malformed webhook JSON payload.")

    ev_type = event.get("type", "")
    obj = (event.get("data") or {}).get("object") or {}
    metadata = obj.get("metadata") or {}
    user_ref = obj.get("client_reference_id") or metadata.get("user_id")

    if not user_ref:
        return {"status": "ignored", "detail": "Missing user reference."}

    try:
        user_uuid = uuid.UUID(str(user_ref))
    except ValueError:
        return {"status": "ignored", "detail": "Invalid user UUID format."}

    user = db.execute(select(User).where(User.id == user_uuid)).scalar_one_or_none()
    if not user:
        return {"status": "ignored", "detail": "User not found."}

    if ev_type in ("checkout.session.completed", "invoice.payment_succeeded"):
        plan = metadata.get("plan", "yearly")
        days = settings.YEARLY_PLAN_DURATION_DAYS if plan == "yearly" else settings.MONTHLY_PLAN_DURATION_DAYS
        user.premium_until = datetime.now(timezone.utc) + timedelta(days=days)
        db.commit()
        return {"status": "success", "event": ev_type, "premium_until": user.premium_until.isoformat()}

    if ev_type in ("customer.subscription.deleted",):
        user.premium_until = datetime.now(timezone.utc)
        db.commit()
        return {"status": "success", "event": ev_type, "premium_until": user.premium_until.isoformat()}

    return {"status": "processed", "event": ev_type}
