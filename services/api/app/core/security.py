import logging
import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.core.config import settings

# Configure logger without sensitive PII
logger = logging.getLogger("aurahealth.security")
security_bearer = HTTPBearer(auto_error=False)


def create_dev_token(user_id: str, email: str = "test@aurahealth.ai", expires_in_hours: int = 24) -> str:
    """Utility to generate a signed JWT token for development and test suites."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "email": email,
        "role": "authenticated",
        "aud": "authenticated",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=expires_in_hours)).timestamp()),
    }
    return jwt.encode(payload, settings.SUPABASE_JWT_SECRET, algorithm="HS256")


def decode_access_token(token: str) -> Dict[str, Any]:
    """Verify and decode a Supabase JWT access token."""
    try:
        # In Supabase, the JWT is typically signed with the project JWT Secret (HS256)
        payload = jwt.decode(
            token,
            settings.SUPABASE_JWT_SECRET,
            algorithms=["HS256"],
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


async def get_current_user_id(
    auth: Optional[HTTPAuthorizationCredentials] = Depends(security_bearer),
) -> uuid.UUID:
    """Dependency returning the verified user UUID from the Bearer token."""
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
        )

    try:
        return uuid.UUID(sub)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed token: invalid subject UUID.",
        )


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
