import uuid
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user_id
from app.schemas.consent import ConsentCreate, ConsentResponse, ConsentStatusResponse
from app.services.user_service import record_user_consent, get_user_consent_status

router = APIRouter(prefix="/v1/consents", tags=["Consents"])


@router.post("", response_model=ConsentResponse, status_code=status.HTTP_201_CREATED)
def create_consent(
    body: ConsentCreate,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Record a legally binding timestamped consent (disclaimer, health_data, tos)."""
    consent = record_user_consent(
        db, user_id=user_id, consent_type=body.type, version=body.version
    )
    return ConsentResponse.model_validate(consent)


@router.get("", response_model=ConsentStatusResponse)
def get_consent_status(
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Check user's current consent flags and whether they have unlocked AI chat access."""
    return get_user_consent_status(db, user_id=user_id)
