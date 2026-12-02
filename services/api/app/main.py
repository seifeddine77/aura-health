import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.core.config import settings
from app.core.database import engine, Base
from app.models import (  # noqa: F401 - register all SQLAlchemy tables on Base.metadata
    User,
    Consent,
    HealthProfile,
    Conversation,
    Message,
    LabReport,
    LabResult,
    UsageCounter,
    SafetyEvent,
    DailyCheckIn,
)
from app.routers import health, auth, consents, profile, user, chat, reports, webhooks, checkins, billing

logging.basicConfig(
    level=logging.INFO,
    format='{"timestamp":"%(asctime)s","level":"%(levelname)s","logger":"%(name)s","message":"%(message)s"}',
)
logger = logging.getLogger("aurahealth.api")


def _ensure_schema_and_demo_seed():
    """Ensure all database tables and required columns exist without injecting dummy user data."""
    Base.metadata.create_all(bind=engine)

    if "sqlite" in str(engine.url):
        try:
            with engine.begin() as conn:
                res = conn.execute(text("PRAGMA table_info(users)"))
                cols = {row[1] for row in res.fetchall()}
                if cols:
                    if "full_name" not in cols:
                        conn.execute(text("ALTER TABLE users ADD COLUMN full_name VARCHAR(120)"))
                    if "password_hash" not in cols:
                        conn.execute(text("ALTER TABLE users ADD COLUMN password_hash VARCHAR(255)"))
        except Exception as exc:
            logger.warning(f"SQLite column introspection skipped: {type(exc).__name__}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings.validate_runtime_security()
    _ensure_schema_and_demo_seed()
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="AuraHealth: Integrative Health AI Assistant Backend API",
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_origin_regex=settings.CORS_ORIGIN_REGEX if not settings.is_production else None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    if request.url.path.startswith("/v1/") and "text/event-stream" not in response.headers.get("content-type", ""):
        response.headers.setdefault("Cache-Control", "no-store")
    return response


def log_request(method: str, path: str, status_code: int, duration_ms: float):
    logger.info(f"HTTP {method} {path} returned {status_code} in {duration_ms}ms")


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled server error on {request.method} {request.url.path}: {type(exc).__name__}")
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An internal server error occurred. Please try again later."},
    )


app.include_router(health.router)
app.include_router(auth.router)
app.include_router(consents.router)
app.include_router(profile.router)
app.include_router(user.router)
app.include_router(chat.router)
app.include_router(reports.router)
app.include_router(checkins.router)
app.include_router(webhooks.router)
app.include_router(billing.router)


@app.get("/")
async def root():
    return {
        "app": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "operational",
        "documentation": "/docs" if settings.DEBUG else "hidden in production",
    }
