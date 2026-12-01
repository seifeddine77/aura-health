import logging
import os
import uuid
from typing import Optional
import httpx

from app.core.config import settings

logger = logging.getLogger("aurahealth.storage_service")


def is_supabase_storage_configured() -> bool:
    """Return True when non-placeholder Supabase Storage credentials are configured."""
    return bool(
        settings.SUPABASE_URL
        and "mock.supabase.co" not in settings.SUPABASE_URL
        and "your-project.supabase.co" not in settings.SUPABASE_URL
        and settings.SUPABASE_SERVICE_ROLE_KEY
        and settings.SUPABASE_SERVICE_ROLE_KEY not in ("mock-service-role-key", "your-service-role-key")
    )


def _supabase_headers(content_type: Optional[str] = None) -> dict:
    headers = {
        "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
    }
    if content_type:
        headers["Content-Type"] = content_type
    return headers


def store_lab_artifact(
    user_id: uuid.UUID,
    file_id: uuid.UUID,
    filename: str,
    content: bytes,
    content_type: Optional[str] = None,
) -> str:
    """Persist uploaded lab file to Supabase Storage when configured, otherwise local disk."""
    safe_base = os.path.basename(filename or f"report_{file_id}.pdf").replace(" ", "_")
    object_key = f"{user_id}/{file_id}_{safe_base}"

    if is_supabase_storage_configured():
        bucket = settings.SUPABASE_STORAGE_BUCKET
        upload_url = f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/{bucket}/{object_key}"
        resp = httpx.post(
            upload_url,
            headers={**_supabase_headers(content_type or "application/octet-stream"), "x-upsert": "true"},
            content=content,
            timeout=30.0,
        )
        resp.raise_for_status()
        return f"supabase://{bucket}/{object_key}"

    os.makedirs(settings.UPLOAD_STORAGE_DIR, exist_ok=True)
    local_name = f"{user_id}_{file_id}_{safe_base}"
    storage_path = os.path.join(settings.UPLOAD_STORAGE_DIR, local_name)
    with open(storage_path, "wb") as f:
        f.write(content)
    return storage_path


def delete_lab_artifact(file_path: Optional[str]) -> None:
    """Remove stored lab report binary from Supabase Storage or local disk safely."""
    if not file_path or str(file_path).startswith("manual://"):
        return

    if str(file_path).startswith("supabase://"):
        if not is_supabase_storage_configured():
            return
        rest = str(file_path)[len("supabase://"):]
        if "/" not in rest:
            return
        bucket, object_key = rest.split("/", 1)
        delete_url = f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/{bucket}/{object_key}"
        try:
            httpx.delete(delete_url, headers=_supabase_headers(), timeout=15.0)
        except Exception as exc:
            logger.warning(f"Failed deleting Supabase Storage object: {type(exc).__name__}")
        return

    if os.path.exists(file_path):
        try:
            os.remove(file_path)
        except OSError as exc:
            logger.warning(f"Failed deleting local lab artifact: {type(exc).__name__}")
