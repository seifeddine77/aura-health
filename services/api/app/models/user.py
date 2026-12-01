import uuid
from datetime import datetime, timezone
from typing import Optional, List, TYPE_CHECKING
from sqlalchemy import String, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base

if TYPE_CHECKING:
    from app.models.consent import Consent
    from app.models.health_profile import HealthProfile
    from app.models.chat import Conversation
    from app.models.lab import LabReport
    from app.models.usage import UsageCounter
    from app.models.checkin import DailyCheckIn


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    full_name: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    password_hash: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )
    locale: Mapped[str] = mapped_column(String(10), default="en", nullable=False)
    premium_until: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    deleted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    consents: Mapped[List["Consent"]] = relationship("Consent", back_populates="user", cascade="all, delete-orphan")
    profile: Mapped[Optional["HealthProfile"]] = relationship("HealthProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    conversations: Mapped[List["Conversation"]] = relationship("Conversation", back_populates="user", cascade="all, delete-orphan")
    lab_reports: Mapped[List["LabReport"]] = relationship("LabReport", back_populates="user", cascade="all, delete-orphan")
    usage_counters: Mapped[List["UsageCounter"]] = relationship("UsageCounter", back_populates="user", cascade="all, delete-orphan")
    checkins: Mapped[List["DailyCheckIn"]] = relationship("DailyCheckIn", back_populates="user", cascade="all, delete-orphan")

    @property
    def is_premium(self) -> bool:
        if not self.premium_until:
            return False
        now = datetime.now(timezone.utc)
        prem_time = self.premium_until
        if prem_time.tzinfo is None:
            prem_time = prem_time.replace(tzinfo=timezone.utc)
        return prem_time > now
