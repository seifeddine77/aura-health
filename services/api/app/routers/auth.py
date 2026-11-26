import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import select
from app.core.database import get_db
from app.core.security import get_current_user_id
from app.services.user_service import get_or_create_user, get_user_consent_status
from app.schemas.user import UserResponse
from app.schemas.consent import ConsentStatusResponse
from pydantic import BaseModel, EmailStr
from app.models.user import User

router = APIRouter(prefix="/v1/auth", tags=["Auth & Onboarding"])


class SyncUserRequest(BaseModel):
    email: EmailStr
    locale: str = "en"


class AuthStatusResponse(BaseModel):
    user: UserResponse
    consents: ConsentStatusResponse


class DevTokenRequest(BaseModel):
    email: EmailStr = "demo@aurahealth.ai"
    user_id: str = "777068de-d292-4647-8061-713fe2ccbef2"


@router.post("/dev-token")
def get_or_create_dev_token(
    body: DevTokenRequest = DevTokenRequest(),
    db: Session = Depends(get_db),
):
    """Generate signed JWT token and auto-seed user & consents for seamless dev/testing."""
    from app.core.security import create_dev_token
    from app.services.user_service import record_user_consent

    uid = uuid.UUID(body.user_id) if body.user_id else uuid.uuid4()
    get_or_create_user(db, user_id=uid, email=str(body.email), locale="fr")
    record_user_consent(db, user_id=uid, consent_type="disclaimer", policy_version="1.0")
    record_user_consent(db, user_id=uid, consent_type="health_data", policy_version="1.0")
    db.commit()

    token = create_dev_token(user_id=str(uid), email=str(body.email), expires_in_hours=72)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user_id": str(uid),
        "email": str(body.email),
    }


@router.post("/sync", response_model=AuthStatusResponse)
def sync_authenticated_user(
    body: SyncUserRequest,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Sync user record from Supabase authentication and return onboarding/consent status."""
    user = get_or_create_user(db, user_id=user_id, email=body.email, locale=body.locale)
    consent_status = get_user_consent_status(db, user_id=user_id)
    return AuthStatusResponse(
        user=UserResponse.model_validate(user),
        consents=consent_status,
    )


@router.get("/me", response_model=UserResponse)
def get_my_account(
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Get authenticated user metadata."""
    stmt = select(User).where(User.id == user_id)
    result = db.execute(stmt)
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found in database. Please call /v1/auth/sync first.",
        )
    return UserResponse.model_validate(user)
