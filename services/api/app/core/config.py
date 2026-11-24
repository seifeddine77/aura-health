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

    # Database URLs (Default SQLite in-memory or local postgres for dev/tests)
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

    # Anthropic Claude API
    ANTHROPIC_API_KEY: Optional[str] = None
    ANTHROPIC_CHAT_MODEL: str = "claude-3-5-sonnet-20241022"
    ANTHROPIC_FAST_MODEL: str = "claude-3-5-haiku-20241022"

    # RevenueCat
    REVENUECAT_API_KEY: Optional[str] = None
    REVENUECAT_WEBHOOK_SECRET: Optional[str] = None

    # Encryption Key (32 bytes)
    ENCRYPTION_SECRET_KEY: str = "aurahealth-super-secret-key-32b!"

    # Quotas
    FREE_MESSAGES_PER_DAY: int = 5
    FREE_REPORTS_PER_MONTH: int = 1

    # Observability
    SENTRY_DSN: Optional[str] = None

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    @field_validator("ALLOWED_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",") if i.strip()]
        elif isinstance(v, list):
            return v
        return []


settings = Settings()
