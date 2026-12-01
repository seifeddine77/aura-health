import uuid
from typing import Literal
import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.user import User

router = APIRouter(prefix="/v1/billing", tags=["Billing & Checkout"])


class CheckoutSessionRequest(BaseModel):
    plan: Literal["monthly", "yearly"] = "yearly"


class CheckoutSessionResponse(BaseModel):
    checkout_url: str
    session_id: str


@router.post("/checkout-session", response_model=CheckoutSessionResponse)
def create_stripe_checkout_session(
    body: CheckoutSessionRequest,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Create a live Stripe Checkout Session for Web Premium upgrades when Stripe keys are configured."""
    price_id = (
        settings.STRIPE_PRICE_ID_YEARLY
        if body.plan == "yearly"
        else settings.STRIPE_PRICE_ID_MONTHLY
    )
    if not settings.STRIPE_SECRET_KEY or not price_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Web subscription checkout is not configured yet (missing STRIPE_SECRET_KEY or Stripe Price ID).",
        )

    user = db.execute(select(User).where(User.id == user_id)).scalar_one_or_none()
    if not user or user.deleted_at is not None:
        raise HTTPException(status_code=404, detail="User account not found.")

    web_base = settings.APP_WEB_URL.rstrip("/")
    form_data = {
        "mode": "subscription",
        "success_url": f"{web_base}/paywall?checkout=success",
        "cancel_url": f"{web_base}/paywall?checkout=cancel",
        "client_reference_id": str(user.id),
        "customer_email": user.email,
        "line_items[0][price]": price_id,
        "line_items[0][quantity]": "1",
        "metadata[plan]": body.plan,
        "metadata[user_id]": str(user.id),
    }

    try:
        resp = httpx.post(
            f"{settings.STRIPE_API_BASE_URL.rstrip('/')}/v1/checkout/sessions",
            auth=(settings.STRIPE_SECRET_KEY, ""),
            data=form_data,
            timeout=20.0,
        )
        if resp.status_code >= 400:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Payment gateway rejected checkout session creation.",
            )
        payload = resp.json()
        checkout_url = payload.get("url")
        session_id = payload.get("id")
        if not checkout_url or not session_id:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Payment gateway returned an incomplete checkout response.",
            )
        return CheckoutSessionResponse(checkout_url=checkout_url, session_id=session_id)
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to reach Stripe payment gateway.",
        )
