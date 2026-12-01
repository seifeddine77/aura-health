import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger("aurahealth.email_service")


def is_smtp_configured() -> bool:
    """Return True when real SMTP credentials and host are configured for outbound email."""
    return bool(settings.SMTP_HOST and settings.SMTP_HOST.strip() and settings.SMTP_FROM_EMAIL)


def send_password_reset_email(to_email: str, reset_token: str) -> bool:
    """Send password reset instructions over SMTP when configured; returns True if delivered."""
    if not is_smtp_configured():
        logger.warning("SMTP_HOST is not configured; password reset email was not sent.")
        return False

    reset_url = f"{settings.APP_WEB_URL.rstrip('/')}/reset-password?token={reset_token}"
    msg = EmailMessage()
    msg["Subject"] = "AuraHealth — Password Reset Instructions"
    msg["From"] = settings.SMTP_FROM_EMAIL
    msg["To"] = to_email
    msg.set_content(
        "You requested a password reset for your AuraHealth account.\n\n"
        f"Reset your password using the secure link below (valid for {settings.PASSWORD_RESET_EXPIRE_MINUTES} minutes):\n"
        f"{reset_url}\n\n"
        f"If the link does not open directly, enter this reset token in the app:\n{reset_token}\n\n"
        "If you did not request this change, you can safely ignore this message."
    )

    try:
        if settings.SMTP_PORT == 465:
            with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
                if settings.SMTP_USER and settings.SMTP_PASSWORD:
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.send_message(msg)
        else:
            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
                if settings.SMTP_USE_TLS:
                    server.starttls()
                if settings.SMTP_USER and settings.SMTP_PASSWORD:
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.send_message(msg)
        return True
    except Exception as exc:
        logger.error(f"Failed sending password reset email via SMTP: {type(exc).__name__}")
        return False
