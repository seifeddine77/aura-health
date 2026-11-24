import uuid
from datetime import date
from typing import Optional, Dict, Any, List, TYPE_CHECKING
from sqlalchemy import String, Date, Numeric, Boolean, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base

if TYPE_CHECKING:
    from app.models.user import User


class HealthProfile(Base):
    __tablename__ = "health_profiles"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    first_name: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    birth_date: Mapped[date] = mapped_column(Date, nullable=False)
    sex: Mapped[str] = mapped_column(String(20), nullable=False)  # 'female', 'male', 'other'
    height_cm: Mapped[Optional[float]] = mapped_column(Numeric(5, 2), nullable=True)
    weight_kg: Mapped[Optional[float]] = mapped_column(Numeric(5, 2), nullable=True)
    pregnant: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    conditions: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    allergies: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    medications: Mapped[List[Dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    lifestyle: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    goals: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)

    user: Mapped["User"] = relationship("User", back_populates="profile")
