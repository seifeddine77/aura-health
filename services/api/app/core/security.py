import logging
import hashlib
import hmac
import secrets
import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.models.user import User

# Configure logger without sensitive PII
logger = logging.getLogger("aurahealth.security")
security_bearer = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    """Hash a plaintext password using PBKDF2-HMAC-SHA256 with a random 16-byte salt."""
    salt = secrets.token_hex(16)
    derived = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        settings.PASSWORD_HASH_ITERATIONS,
    )
    return f"pbkdf2_sha256${salt}${derived.hex()}"


def verify_password(password: str, stored_hash: Optional[str]) -> bool:
    """Verify plaintext password against stored PBKDF2-HMAC-SHA256 hash."""
    if not stored_hash or "$" not in stored_hash:
        return False
    try:
        scheme, salt, expected_hex = stored_hash.split("$", 2)
        if scheme != "pbkdf2_sha256":
            return False
        derived = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt.encode("utf-8"),
            settings.PASSWORD_HASH_ITERATIONS,
        )
        return hmac.compare_digest(derived.hex(), expected_hex)
    except Exception as exc:
        logger.warning(f"Malformed password hash verification error: {type(exc).__name__}")
        return False


def password_fingerprint(password_hash: Optional[str]) -> str:
    """Short non-reversible hash binding password reset tokens to the current password state."""
    return hashlib.sha256((password_hash or "").encode("utf-8")).hexdigest()[:16]


def create_password_reset_token(
    user_id: str,
    email: str,
    password_hash: Optional[str],
) -> str:
    """Create a short-lived single-use JWT reset token invalidated once password changes."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "email": email,
        "purpose": "password_reset",
        "pwd_fp": password_fingerprint(password_hash),
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=settings.PASSWORD_RESET_EXPIRE_MINUTES)).timestamp()),
    }
    return jwt.encode(payload, settings.SUPABASE_JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def decode_password_reset_token(token: str) -> Dict[str, Any]:
    """Verify and decode a password reset token, enforcing expiration and purpose."""
    payload = decode_access_token(token)
    if payload.get("purpose") != "password_reset":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid password reset token.",
        )
    return payload


def create_dev_token(
    user_id: str,
    email: str = settings.DEMO_USER_EMAIL,
    expires_in_hours: Optional[int] = None,
) -> str:
    """Generate a signed JWT token with configured expiration and algorithm."""
    now = datetime.now(timezone.utc)
    ttl_hours = expires_in_hours if expires_in_hours is not None else settings.JWT_EXPIRATION_HOURS
    payload = {
        "sub": user_id,
        "email": email,
        "role": "authenticated",
        "aud": "authenticated",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=ttl_hours)).timestamp()),
    }
    return jwt.encode(payload, settings.SUPABASE_JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def decode_access_token(token: str) -> Dict[str, Any]:
    """Verify and decode a Supabase JWT access token."""
    try:
        # In Supabase, the JWT is typically signed with the project JWT Secret (HS256)
        payload = jwt.decode(
            token,
            settings.SUPABASE_JWT_SECRET,
            algorithms=[settings.JWT_ALGORITHM],
            options={"verify_aud": False},  # Audience is often 'authenticated'
        )
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session has expired. Please sign in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except jwt.PyJWTError as e:
        logger.warning(f"Failed JWT verification attempt: {type(e).__name__}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials.",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_verified_token_user_id(
    auth: Optional[HTTPAuthorizationCredentials] = Depends(security_bearer),
) -> uuid.UUID:
    """Validate Bearer JWT signature/expiration and return subject UUID without querying DB."""
    if not auth or not auth.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials missing.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_access_token(auth.credentials)
    sub = payload.get("sub")
    if not sub:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed token: subject missing.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        return uuid.UUID(sub)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed token: invalid subject UUID.",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_current_user_id(
    auth: Optional[HTTPAuthorizationCredentials] = Depends(security_bearer),
    db: Optional[Session] = Depends(get_db),
) -> uuid.UUID:
    """Verify Bearer JWT AND confirm the user account still exists and is active in DB."""
    user_uuid = await get_verified_token_user_id(auth=auth)

    if db is not None:
        row = db.execute(
            select(User.id, User.deleted_at).where(User.id == user_uuid)
        ).first()
        if not row or row[1] is not None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User account does not exist or has been deactivated.",
                headers={"WWW-Authenticate": "Bearer"},
            )

    return user_uuid


def sanitize_log_payload(data: Dict[str, Any]) -> Dict[str, Any]:
    """Scrub sensitive health information, passwords, and message text from logs."""
    sensitive_keys = {
        "password",
        "token",
        "content",
        "allergies",
        "medications",
        "conditions",
        "raw_extraction",
        "messages",
    }
    sanitized = {}
    for k, v in data.items():
        if k in sensitive_keys:
            sanitized[k] = "[REDACTED]"
        elif isinstance(v, dict):
            sanitized[k] = sanitize_log_payload(v)
        else:
            sanitized[k] = v
    return sanitized
