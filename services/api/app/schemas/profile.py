import uuid
from datetime import date
from typing import Optional, List, Dict, Any, Literal
from pydantic import BaseModel, Field, ConfigDict, field_validator


SexType = Literal["female", "male", "other"]


class MedicationItem(BaseModel):
    name: str
    dose: Optional[str] = None
    frequency: Optional[str] = None


class LifestyleInfo(BaseModel):
    sleep_hours: Optional[float] = Field(None, ge=0, le=24)
    activity_level: Optional[Literal["sedentary", "light", "moderate", "active", "very_active"]] = None
    smoking: Optional[bool] = None
    alcohol: Optional[Literal["none", "occasional", "moderate", "heavy"]] = None


class HealthProfileBase(BaseModel):
    first_name: Optional[str] = None
    birth_date: date
    sex: SexType
    height_cm: Optional[float] = Field(None, ge=30, le=300)
    weight_kg: Optional[float] = Field(None, ge=2, le=500)
    pregnant: bool = False
    conditions: List[str] = Field(default_factory=list)
    allergies: List[str] = Field(default_factory=list)
    medications: List[Dict[str, Any]] = Field(default_factory=list)
    lifestyle: Dict[str, Any] = Field(default_factory=dict)
    goals: List[str] = Field(default_factory=list)

    @field_validator("birth_date")
    @classmethod
    def validate_birth_date(cls, v: date) -> date:
        if v > date.today():
            raise ValueError("birth_date cannot be in the future.")
        if v < date(1900, 1, 1):
            raise ValueError("birth_date must be on or after 1900-01-01.")
        return v


class HealthProfileCreate(HealthProfileBase):
    pass


class HealthProfileUpdate(BaseModel):
    first_name: Optional[str] = None
    birth_date: Optional[date] = None
    sex: Optional[SexType] = None
    height_cm: Optional[float] = Field(None, ge=30, le=300)
    weight_kg: Optional[float] = Field(None, ge=2, le=500)
    pregnant: Optional[bool] = None
    conditions: Optional[List[str]] = None
    allergies: Optional[List[str]] = None
    medications: Optional[List[Dict[str, Any]]] = None
    lifestyle: Optional[Dict[str, Any]] = None
    goals: Optional[List[str]] = None

    @field_validator("birth_date")
    @classmethod
    def validate_birth_date(cls, v: Optional[date]) -> Optional[date]:
        if v is None:
            return v
        if v > date.today():
            raise ValueError("birth_date cannot be in the future.")
        if v < date(1900, 1, 1):
            raise ValueError("birth_date must be on or after 1900-01-01.")
        return v


class HealthProfileResponse(HealthProfileBase):
    user_id: uuid.UUID

    model_config = ConfigDict(from_attributes=True)
