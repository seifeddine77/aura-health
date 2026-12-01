import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any, Union
from pydantic import BaseModel, Field, ConfigDict


class MessageCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=4000)
    conversation_id: Optional[Union[uuid.UUID, str]] = None
    attachments: List[Dict[str, Any]] = Field(default_factory=list)


class MessageResponse(BaseModel):
    id: Union[uuid.UUID, str]
    conversation_id: Union[uuid.UUID, str]
    role: str
    content: str
    attachments: List[Dict[str, Any]] = Field(default_factory=list)
    safety_flags: Dict[str, Any] = Field(default_factory=dict)
    tokens_in: int = 0
    tokens_out: int = 0
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ConversationResponse(BaseModel):
    id: Union[uuid.UUID, str]
    user_id: Union[uuid.UUID, str]
    title: str
    created_at: datetime
    updated_at: datetime
    messages: Optional[List[MessageResponse]] = None

    model_config = ConfigDict(from_attributes=True)


class StructuredMedicalResponse(BaseModel):
    """6-part required structure for every medical / health assistant answer."""
    simple_summary: str = Field(..., description="2-3 simple, compassionate sentences summarizing the situation")
    modern_perspective: str = Field(..., description="Modern / functional medicine insights and evidence-based physiological mechanisms")
    traditional_tcm_perspective: str = Field(..., description="Traditional Chinese Medicine / holistic perspective, explicitly labeled as traditional")
    follow_up_suggestions: List[str] = Field(..., description="Suggested lab tests or lifestyle habits to explore with a doctor")
    questions_for_doctor: List[str] = Field(..., description="Specific questions to ask a healthcare professional")
    when_to_seek_care: str = Field(..., description="Red flag signs and clear emergency guidance")
    disclaimer: str = Field(
        default="AuraHealth provides educational information only and does not diagnose, treat, or prescribe. Consult a licensed healthcare provider for personal medical care.",
        description="Mandatory medical disclaimer",
    )
