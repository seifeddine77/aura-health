import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, ConfigDict


class UserBase(BaseModel):
    email: EmailStr
    locale: str = "en"
    full_name: Optional[str] = None


class UserCreate(UserBase):
    pass


class UserResponse(UserBase):
    id: uuid.UUID
    created_at: datetime
    premium_until: Optional[datetime] = None
    is_premium: bool = False

    model_config = ConfigDict(from_attributes=True)
