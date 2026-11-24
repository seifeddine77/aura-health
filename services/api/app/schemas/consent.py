import uuid
from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict


ConsentType = Literal["disclaimer", "health_data", "tos"]


class ConsentCreate(BaseModel):
    type: ConsentType
    version: str = "1.0"


class ConsentResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    type: str
    version: str
    accepted_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ConsentStatusResponse(BaseModel):
    disclaimer_accepted: bool
    health_data_accepted: bool
    tos_accepted: bool
    can_access_chat: bool
