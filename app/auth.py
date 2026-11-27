"""Passwords, sign-in sessions, and request authentication.

Only the standard library is used for hashing and tokens, so there is nothing extra to install.

* Passwords: scrypt with a random salt per password.
* Sessions: a random token in an HttpOnly cookie. The database stores only its SHA-256 hash.
* Cross-site requests: the cookie is SameSite=Lax, and unsafe methods also have their Origin checked.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import os
import re
import secrets
from datetime import UTC, datetime, timedelta
from urllib.parse import urlparse

from sqlmodel import Session, select
from starlette.requests import Request

from app.config import Settings
from app.errors import AppError
from app.models import AuthSession, User, utcnow

_SCRYPT_N = 2**15
_SCRYPT_R = 8
_SCRYPT_P = 1
_SCRYPT_MAXMEM = 64 * 1024 * 1024
_SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}
_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

MIN_PASSWORD = 10
MAX_PASSWORD = 128


def cookie_name(settings: Settings) -> str:
    # The __Host- prefix makes browsers refuse the cookie unless it is Secure and path-wide.
    return "__Host-orbit_session" if settings.cookie_secure else "orbit_session"


def _b64(value: bytes) -> str:
    return base64.b64encode(value).decode("ascii")


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.scrypt(
        password.encode(),
        salt=salt,
        n=_SCRYPT_N,
        r=_SCRYPT_R,
        p=_SCRYPT_P,
        maxmem=_SCRYPT_MAXMEM,
        dklen=32,
    )
    return f"scrypt${_SCRYPT_N}${_SCRYPT_R}${_SCRYPT_P}${_b64(salt)}${_b64(digest)}"


def verify_password(password: str, stored: str) -> bool:
    try:
        scheme, n, r, p, salt, expected = stored.split("$")
        if scheme != "scrypt":
            return False
        digest = hashlib.scrypt(
            password.encode(),
            salt=base64.b64decode(salt),
            n=int(n),
            r=int(r),
            p=int(p),
            maxmem=_SCRYPT_MAXMEM,
            dklen=32,
        )
        return hmac.compare_digest(digest, base64.b64decode(expected))
    except (ValueError, TypeError):
        return False


# Checked when an email is unknown, so a missing account takes as long as a wrong password.
_DUMMY_HASH = hash_password(secrets.token_urlsafe(16))


def burn_password_check(password: str) -> None:
    verify_password(password, _DUMMY_HASH)


def normalize_email(email: str) -> str:
    return email.strip().lower()


def validate_credentials(email: str, password: str) -> None:
    if len(email) > 254 or not _EMAIL.match(email):
        raise AppError(422, "VALIDATION_ERROR", "Enter a valid email address.")
    if len(password) < MIN_PASSWORD:
        raise AppError(
            422, "VALIDATION_ERROR", f"Use a password of at least {MIN_PASSWORD} characters."
        )
    if len(password) > MAX_PASSWORD:
        raise AppError(
            422, "VALIDATION_ERROR", f"Use a password of at most {MAX_PASSWORD} characters."
        )
    if password.strip().lower() == email:
        raise AppError(422, "VALIDATION_ERROR", "The password must not be your email address.")


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _aware(value: datetime) -> datetime:
    return value if value.tzinfo is not None else value.replace(tzinfo=UTC)


def start_session(session: Session, user: User, settings: Settings) -> str:
    """Create a sign-in and return the raw token. Only its hash is stored."""
    token = secrets.token_urlsafe(32)
    session.add(
        AuthSession(
            token_hash=token_hash(token),
            user_id=user.id,
            expires_at=utcnow() + timedelta(days=settings.session_days),
        )
    )
    # Drop this user's expired sign-ins while we are here, so the table does not grow forever.
    for stale in session.exec(
        select(AuthSession).where(AuthSession.user_id == user.id, AuthSession.expires_at < utcnow())
    ).all():
        session.delete(stale)
    session.commit()
    return token


def end_session(session: Session, token: str | None) -> None:
    if not token:
        return
    row = session.get(AuthSession, token_hash(token))
    if row is not None:
        session.delete(row)
        session.commit()


def end_all_sessions(session: Session, user_id: str) -> None:
    for row in session.exec(select(AuthSession).where(AuthSession.user_id == user_id)).all():
        session.delete(row)
    session.commit()


def origin_allowed(request: Request, settings: Settings) -> bool:
    """Block browser requests that come from another site. Requests without Origin are not browsers."""
    origin = request.headers.get("origin")
    if not origin:
        return True
    host = urlparse(origin).netloc
    if host and host == request.headers.get("host", ""):
        return True
    return origin in settings.cors_origin_list


def authenticate_request(session: Session, request: Request, settings: Settings) -> User:
    token = request.cookies.get(cookie_name(settings))
    if not token:
        raise AppError(401, "UNAUTHORIZED", "Sign in to continue.")
    if request.method not in _SAFE_METHODS and not origin_allowed(request, settings):
        raise AppError(403, "FORBIDDEN", "Cross-site request blocked.")
    row = session.get(AuthSession, token_hash(token))
    if row is None or _aware(row.expires_at) <= datetime.now(UTC):
        raise AppError(401, "UNAUTHORIZED", "Your session has expired. Sign in again.")
    user = session.get(User, row.user_id)
    if user is None or not user.is_active:
        raise AppError(401, "UNAUTHORIZED", "Sign in to continue.")
    return user
