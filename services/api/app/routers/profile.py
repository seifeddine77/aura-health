import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user_id
from app.schemas.profile import (
    HealthProfileCreate,
    HealthProfileUpdate,
    HealthProfileResponse,
)
from app.services.user_service import (
    get_health_profile,
    upsert_health_profile,
    update_health_profile,
)

router = APIRouter(prefix="/v1/profile", tags=["Health Profile"])


@router.get("", response_model=HealthProfileResponse)
def get_my_health_profile(
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Retrieve the user's health profile."""
    profile = get_health_profile(db, user_id=user_id)
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Health profile not found. Please create one.",
        )
    return HealthProfileResponse.model_validate(profile)


@router.put("", response_model=HealthProfileResponse)
def save_health_profile(
    body: HealthProfileCreate,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Create or update full health profile."""
    profile = upsert_health_profile(db, user_id=user_id, profile_data=body)
    return HealthProfileResponse.model_validate(profile)


@router.patch("", response_model=HealthProfileResponse)
def patch_health_profile(
    body: HealthProfileUpdate,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Partially update specific fields in health profile."""
    profile = update_health_profile(db, user_id=user_id, update_data=body)
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Health profile not found. Use PUT to create.",
        )
    return HealthProfileResponse.model_validate(profile)
