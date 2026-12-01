import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, ConfigDict, Field
from app.schemas.profile import HealthProfileResponse
from app.schemas.consent import ConsentResponse
from app.schemas.chat import ConversationResponse
from app.schemas.lab import LabReportResponse


class QuotaStatusResponse(BaseModel):
    is_premium: bool
    messages_used_today: int
    messages_limit_today: int
    messages_remaining_today: int
    reports_used_this_month: int
    reports_limit_this_month: int
    reports_remaining_this_month: int
    can_send_message: bool
    can_upload_report: bool


class SafetyEventCreate(BaseModel):
    type: str
    user_id: Optional[uuid.UUID] = None


class SafetyEventResponse(BaseModel):
    id: uuid.UUID
    type: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class GDPRDataExportResponse(BaseModel):
    user_id: uuid.UUID
    email: str
    full_name: Optional[str] = None
    locale: str
    created_at: datetime
    export_timestamp: datetime
    consents: List[ConsentResponse]
    health_profile: Optional[HealthProfileResponse] = None
    conversations: List[ConversationResponse]
    lab_reports: List[LabReportResponse]
    daily_checkins: List[Dict[str, Any]] = Field(default_factory=list)
