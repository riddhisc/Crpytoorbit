"""Sends the password reset email. Standard library only.

With no SMTP host configured nothing is sent. A link without a site address (PUBLIC_BASE_URL unset on
a secure host) is never emailed. The link is written to the server log only when
PASSWORD_RESET_LOG_LINKS=true, as a stop-gap while a mail server is being set up.
"""

import smtplib
from email.message import EmailMessage

from app.config import Settings
from app.logging import get_logger

logger = get_logger("mailer")


def send_reset_email(settings: Settings, to: str, link: str) -> None:
    if not settings.smtp_host:
        if settings.password_reset_log_links:
            logger.warning("password_reset_link", to=to, link=link)
        else:
            logger.info("password_reset_not_sent_no_smtp", to=to)
        return
    if not link.startswith(("http://", "https://")):
        logger.error("password_reset_needs_public_base_url", to=to)
        return
    message = EmailMessage()
    message["Subject"] = "Reset your Orbit Ledger password"
    message["From"] = settings.smtp_from or settings.smtp_user
    message["To"] = to
    message.set_content(
        "Someone asked to reset the password for your Orbit Ledger account.\n\n"
        f"Open this link within {settings.password_reset_minutes} minutes to choose a new one:\n"
        f"{link}\n\n"
        "If this was not you, ignore this email. Your password has not changed."
    )
    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
            server.starttls()
            if settings.smtp_user:
                server.login(settings.smtp_user, settings.smtp_password)
            server.send_message(message)
    except Exception:  # noqa: BLE001 — a mail failure must never reveal whether the account exists
        logger.exception("password_reset_email_failed")
