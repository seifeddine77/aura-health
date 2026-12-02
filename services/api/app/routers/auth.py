import uuid
from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from sqlalchemy import select
from pydantic import BaseModel, EmailStr, Field

from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    security_bearer,
    get_current_user_id,
    get_verified_token_user_id,
    decode_access_token,
    create_dev_token,
    hash_password,
    verify_password,
    password_fingerprint,
    create_password_reset_token,
    decode_password_reset_token,
)
from app.services.email_service import send_password_reset_email
from app.services.user_service import (
    get_or_create_user,
    get_user_consent_status,
    record_user_consent,
)
from app.schemas.user import UserResponse
from app.schemas.consent import ConsentStatusResponse
from app.models.user import User

router = APIRouter(prefix="/v1/auth", tags=["Auth & Onboarding"])


class SyncUserRequest(BaseModel):
    email: Optional[EmailStr] = None
    locale: str = "en"


class AuthStatusResponse(BaseModel):
    user: UserResponse
    consents: ConsentStatusResponse


class TokenAuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
    consents: ConsentStatusResponse


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    full_name: Optional[str] = None
    locale: str = "en"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class SocialLoginRequest(BaseModel):
    provider: Literal["google", "apple"]
    email: EmailStr
    full_name: Optional[str] = None
    locale: str = "en"
    id_token: Optional[str] = None


class DevTokenRequest(BaseModel):
    email: EmailStr = settings.DEMO_USER_EMAIL
    user_id: str = settings.DEMO_USER_ID


class UpdateMeRequest(BaseModel):
    locale: Optional[Literal["en", "fr", "ar"]] = None
    full_name: Optional[str] = Field(default=None, min_length=1, max_length=120)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=10)
    new_password: str = Field(..., min_length=6, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=6, max_length=128)


@router.post("/register", response_model=TokenAuthResponse, status_code=status.HTTP_201_CREATED)
def register_user(
    body: RegisterRequest,
    db: Session = Depends(get_db),
):
    """Create a new patient account with email and password."""
    normalized_email = str(body.email).lower().strip()
    existing = db.execute(select(User).where(User.email == normalized_email)).scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists. Please sign in instead.",
        )

    new_user = User(
        id=uuid.uuid4(),
        email=normalized_email,
        full_name=body.full_name.strip() if body.full_name else normalized_email.split("@")[0].title(),
        password_hash=hash_password(body.password),
        locale=body.locale,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    token = create_dev_token(user_id=str(new_user.id), email=new_user.email)
    consents = get_user_consent_status(db, user_id=new_user.id)
    return TokenAuthResponse(
        access_token=token,
        user=UserResponse.model_validate(new_user),
        consents=consents,
    )


@router.post("/login", response_model=TokenAuthResponse)
def login_user(
    body: LoginRequest,
    db: Session = Depends(get_db),
):
    """Authenticate an existing patient account and return JWT + consent status."""
    normalized_email = str(body.email).lower().strip()
    user = db.execute(select(User).where(User.email == normalized_email)).scalar_one_or_none()
    if not user or user.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if user.password_hash:
        if not verify_password(body.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )
    else:
        # Allow configured demo account first login if seeded in non-production without hash
        if (
            not settings.is_production
            and settings.ALLOW_DEMO_AUTH
            and normalized_email == settings.DEMO_USER_EMAIL.lower().strip()
            and body.password == settings.DEMO_USER_PASSWORD
        ):
            user.password_hash = hash_password(settings.DEMO_USER_PASSWORD)
            db.commit()
        else:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

    token = create_dev_token(user_id=str(user.id), email=user.email)
    consents = get_user_consent_status(db, user_id=user.id)
    return TokenAuthResponse(
        access_token=token,
        user=UserResponse.model_validate(user),
        consents=consents,
    )


@router.post("/social", response_model=TokenAuthResponse)
def social_login(
    body: SocialLoginRequest,
    db: Session = Depends(get_db),
):
    """Continue with Google or Apple provider (requires verified OAuth or non-production demo mode)."""
    if settings.is_production or not settings.ALLOW_DEMO_AUTH:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Unverified social authentication is disabled in production. Complete OAuth via Supabase.",
        )

    normalized_email = str(body.email).lower().strip()
    user = db.execute(select(User).where(User.email == normalized_email)).scalar_one_or_none()
    if user and user.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="This account has been deactivated.",
        )

    # Prevent unverified dev social endpoint from bypassing password-protected accounts
    if user and user.password_hash and not body.id_token:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is registered with password credentials. Sign in with password instead.",
        )

    if not user:
        user = User(
            id=uuid.uuid4(),
            email=normalized_email,
            full_name=body.full_name or normalized_email.split("@")[0].title(),
            locale=body.locale,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    token = create_dev_token(user_id=str(user.id), email=user.email)
    consents = get_user_consent_status(db, user_id=user.id)
    return TokenAuthResponse(
        access_token=token,
        user=UserResponse.model_validate(user),
        consents=consents,
    )


@router.post("/dev-token")
def get_or_create_dev_token(
    body: DevTokenRequest = DevTokenRequest(),
    db: Session = Depends(get_db),
):
    """Generate signed JWT token and auto-seed demo user in non-production environments."""
    if settings.is_production or not settings.ALLOW_DEMO_AUTH:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Development demo tokens are disabled in production.",
        )

    uid = uuid.UUID(body.user_id) if body.user_id else uuid.uuid4()
    normalized_email = str(body.email).lower().strip()
    user = get_or_create_user(db, user_id=uid, email=normalized_email, locale="en")
    if not user.password_hash and normalized_email == settings.DEMO_USER_EMAIL.lower().strip():
        user.password_hash = hash_password(settings.DEMO_USER_PASSWORD)
        user.full_name = user.full_name or settings.DEMO_USER_FULL_NAME
        db.commit()

    consents = get_user_consent_status(db, user_id=uid)
    for ctype in ("disclaimer", "health_data", "tos"):
        accepted = (
            (ctype == "disclaimer" and consents.disclaimer_accepted)
            or (ctype == "health_data" and consents.health_data_accepted)
            or (ctype == "tos" and consents.tos_accepted)
        )
        if not accepted:
            record_user_consent(db, user_id=uid, consent_type=ctype, version=settings.CURRENT_POLICY_VERSION)

    token = create_dev_token(user_id=str(uid), email=normalized_email)
    consents_after = get_user_consent_status(db, user_id=uid)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user_id": str(uid),
        "email": normalized_email,
        "user": UserResponse.model_validate(user).model_dump(mode="json"),
        "consents": consents_after.model_dump(),
    }


@router.post("/sync", response_model=AuthStatusResponse)
def sync_authenticated_user(
    body: SyncUserRequest,
    user_id: uuid.UUID = Depends(get_verified_token_user_id),
    db: Session = Depends(get_db),
    auth: Optional[HTTPAuthorizationCredentials] = Depends(security_bearer),
):
    """Sync user record from authentication and return onboarding/consent status."""
    resolved_email = str(body.email).lower().strip() if body.email else ""
    if not resolved_email and auth and hasattr(auth, "credentials") and auth.credentials:
        claims = decode_access_token(auth.credentials)
        resolved_email = str(claims.get("email") or "").lower().strip()
    if not resolved_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email address is required to synchronize account.",
        )

    existing = db.execute(select(User).where(User.id == user_id)).scalar_one_or_none()
    if existing and existing.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="This account has been deactivated.",
        )

    user = get_or_create_user(db, user_id=user_id, email=resolved_email, locale=body.locale)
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
    if not user or user.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found in database. Please call /v1/auth/sync first.",
        )
    return UserResponse.model_validate(user)


@router.patch("/me", response_model=UserResponse)
def update_my_account(
    body: UpdateMeRequest,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Persist user preferences such as UI locale or display name."""
    user = db.execute(select(User).where(User.id == user_id)).scalar_one_or_none()
    if not user or user.deleted_at is not None:
        raise HTTPException(status_code=404, detail="User account not found.")

    if body.locale is not None:
        user.locale = body.locale
    if body.full_name is not None:
        user.full_name = body.full_name.strip()
    db.commit()
    db.refresh(user)
    return UserResponse.model_validate(user)


@router.post("/forgot-password")
def request_password_reset(
    body: ForgotPasswordRequest,
    db: Session = Depends(get_db),
):
    """Send password reset email via configured SMTP without leaking account existence."""
    normalized_email = str(body.email).lower().strip()
    user = db.execute(select(User).where(User.email == normalized_email)).scalar_one_or_none()

    dispatched = False
    if user and user.deleted_at is None:
        reset_token = create_password_reset_token(
            user_id=str(user.id),
            email=user.email,
            password_hash=user.password_hash,
        )
        dispatched = send_password_reset_email(user.email, reset_token)

    return {
        "status": "accepted",
        "email_dispatched": dispatched,
        "message": "If an active account exists for this email, password reset instructions have been sent.",
    }


@router.post("/reset-password")
def confirm_password_reset(
    body: ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    """Validate single-use password reset JWT and update the user's password hash."""
    payload = decode_password_reset_token(body.token)
    sub = payload.get("sub")
    token_fp = payload.get("pwd_fp", "")
    try:
        target_uuid = uuid.UUID(str(sub))
    except ValueError:
        raise HTTPException(status_code=400, detail="Malformed password reset token.")

    user = db.execute(select(User).where(User.id == target_uuid)).scalar_one_or_none()
    if not user or user.deleted_at is not None:
        raise HTTPException(status_code=400, detail="Invalid or expired password reset token.")

    if token_fp != password_fingerprint(user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset link has already been used or invalidated.",
        )

    user.password_hash = hash_password(body.new_password)
    db.commit()
    return {"status": "success", "message": "Password updated successfully. You may now sign in."}


@router.post("/change-password")
def change_my_password(
    body: ChangePasswordRequest,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Change password for authenticated password-based accounts."""
    user = db.execute(select(User).where(User.id == user_id)).scalar_one_or_none()
    if not user or user.deleted_at is not None:
        raise HTTPException(status_code=404, detail="User account not found.")

    if not user.password_hash or not verify_password(body.current_password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Current password is incorrect.",
        )

    user.password_hash = hash_password(body.new_password)
    db.commit()
    return {"status": "success", "message": "Password updated successfully."}
