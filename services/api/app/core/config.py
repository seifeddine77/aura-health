import os
from typing import List, Optional, Union
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    PROJECT_NAME: str = "AuraHealth API"
    VERSION: str = "1.0.0"

    API_HOST: str = "0.0.0.0"
    API_PORT: int = 8000
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:8081",
        "http://127.0.0.1:8081",
        "http://localhost:19006",
    ]
    CORS_ORIGIN_REGEX: Optional[str] = r"^http://(localhost|127\.0\.0\.1)(:\d+)?$"

    # Database URLs (Default SQLite or Postgres for dev/tests)
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/aurahealth"
    SYNC_DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/aurahealth"

    # Redis URL
    REDIS_URL: str = "redis://localhost:6379/0"

    # Supabase Auth & JWT
    SUPABASE_URL: str = "https://mock.supabase.co"
    SUPABASE_ANON_KEY: str = "mock-anon-key"
    SUPABASE_SERVICE_ROLE_KEY: str = "mock-service-role-key"
    SUPABASE_JWT_SECRET: str = "dev-supabase-jwt-secret-for-local-testing-purposes-32chars"
    SUPABASE_STORAGE_BUCKET: str = "lab-reports"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRATION_HOURS: int = 168
    PASSWORD_HASH_ITERATIONS: int = 120_000

    # Demo / Development Seed Settings (Disabled by default for clean production behavior)
    ENABLE_DEMO_SEED: bool = False
    ALLOW_DEMO_AUTH: bool = False
    DEMO_USER_ID: str = "777068de-d292-4647-8061-713fe2ccbef2"
    DEMO_USER_EMAIL: str = "demo@aurahealth.ai"
    DEMO_USER_PASSWORD: str = ""
    DEMO_USER_FULL_NAME: str = ""

    # Storage & Upload Constraints
    UPLOAD_STORAGE_DIR: str = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "..", "storage", "uploads")
    )
    MAX_UPLOAD_FILE_SIZE_MB: int = 10

    # Anthropic Claude API
    ANTHROPIC_API_KEY: Optional[str] = None
    ANTHROPIC_API_BASE_URL: str = "https://api.anthropic.com"
    ANTHROPIC_CHAT_MODEL: str = "claude-3-5-sonnet-20241022"
    ANTHROPIC_FAST_MODEL: str = "claude-3-5-haiku-20241022"
    ANTHROPIC_MAX_TOKENS: int = 2048
    ANTHROPIC_TEMPERATURE: float = 0.3
    SYSTEM_PROMPT_PATH: Optional[str] = None
    CHAT_HISTORY_CONTEXT_LIMIT: int = 10
    MAX_CHECKINS_FETCH: int = 14

    # RevenueCat, Stripe & Plans
    REVENUECAT_API_KEY: Optional[str] = None
    REVENUECAT_WEBHOOK_SECRET: Optional[str] = None
    STRIPE_SECRET_KEY: Optional[str] = None
    STRIPE_WEBHOOK_SECRET: Optional[str] = None
    STRIPE_PRICE_ID_MONTHLY: Optional[str] = None
    STRIPE_PRICE_ID_YEARLY: Optional[str] = None
    STRIPE_API_BASE_URL: str = "https://api.stripe.com"
    STRIPE_WEBHOOK_TOLERANCE_SECONDS: int = 300
    APP_WEB_URL: str = "http://localhost:8081"
    YEARLY_PLAN_DURATION_DAYS: int = 365
    MONTHLY_PLAN_DURATION_DAYS: int = 30

    # Outbound Email (SMTP Password Reset)
    SMTP_HOST: Optional[str] = None
    SMTP_PORT: int = 587
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    SMTP_FROM_EMAIL: str = "no-reply@aurahealth.ai"
    SMTP_USE_TLS: bool = True
    PASSWORD_RESET_EXPIRE_MINUTES: int = 30

    # Legal Policy Version
    CURRENT_POLICY_VERSION: str = "1.0"

    # Encryption Key (32 bytes)
    ENCRYPTION_SECRET_KEY: str = "aurahealth-super-secret-key-32b!"

    # Quotas
    FREE_MESSAGES_PER_DAY: int = 5
    FREE_REPORTS_PER_MONTH: int = 1
    PREMIUM_QUOTA_CEILING: int = 999999

    # Observability
    SENTRY_DSN: Optional[str] = None

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    @property
    def max_upload_file_bytes(self) -> int:
        return self.MAX_UPLOAD_FILE_SIZE_MB * 1024 * 1024

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.lower() == "production"

    def validate_runtime_security(self) -> None:
        """Enforce non-default cryptographic secrets in production environments."""
        if not self.is_production:
            return
        if (
            self.SUPABASE_JWT_SECRET == "dev-supabase-jwt-secret-for-local-testing-purposes-32chars"
            or len(self.SUPABASE_JWT_SECRET.strip()) < 32
        ):
            raise RuntimeError("SUPABASE_JWT_SECRET must be replaced with a >=32-char secret in production.")
        if (
            self.ENCRYPTION_SECRET_KEY == "aurahealth-super-secret-key-32b!"
            or len(self.ENCRYPTION_SECRET_KEY.strip()) < 32
        ):
            raise RuntimeError("ENCRYPTION_SECRET_KEY must be replaced with a >=32-char key in production.")

    @field_validator("ALLOWED_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",") if i.strip()]
        elif isinstance(v, list):
            return v
        return []


settings = Settings()
