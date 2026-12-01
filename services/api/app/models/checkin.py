import uuid
from datetime import datetime, date, timezone
from typing import Optional, List, TYPE_CHECKING
from sqlalchemy import DateTime, Date, Integer, Text, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base

if TYPE_CHECKING:
    from app.models.user import User


class DailyCheckIn(Base):
    """Daily integrative biometric, symptom, and TCM constitution check-in log."""
    __tablename__ = "daily_checkins"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    checkin_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    energy_score: Mapped[int] = mapped_column(Integer, nullable=False, default=3)  # 1-5
    sleep_score: Mapped[int] = mapped_column(Integer, nullable=False, default=3)   # 1-5
    digestion_score: Mapped[int] = mapped_column(Integer, nullable=False, default=3)  # 1-5
    stress_score: Mapped[int] = mapped_column(Integer, nullable=False, default=3)  # 1-5 (higher = calmer)
    symptoms: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    tcm_insight: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    user: Mapped["User"] = relationship("User", back_populates="checkins")
