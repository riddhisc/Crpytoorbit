"""Sign up, sign in, sign out, and delete your account."""

import secrets
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, BackgroundTasks, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy import delete
from sqlmodel import col, select

from app.auth import (
    authenticate_request,
    burn_password_check,
    cookie_name,
    end_all_sessions,
    end_session,
    hash_password,
    normalize_email,
    origin_allowed,
    start_session,
    token_hash,
    validate_credentials,
    verify_password,
)
from app.config import Settings, get_settings
from app.deps import AppSettings, SystemSession
from app.errors import AppError
from app.limiter import limiter
from app.mailer import send_reset_email
from app.models import PasswordReset, User, utcnow
from app.tenancy import purge_tenant

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


class Credentials(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(max_length=256)


class DeleteAccount(BaseModel):
    password: str = Field(max_length=256)


class ForgotPassword(BaseModel):
    email: str = Field(max_length=254)


class ResetPassword(BaseModel):
    token: str = Field(min_length=10, max_length=200)
    password: str = Field(max_length=256)


class AuthConfig(BaseModel):
    auth_required: bool
    allow_registration: bool


class Me(BaseModel):
    email: str
    auth_required: bool
    display_name: str | None = None
    avatar_url: str | None = None
    # False until the person has finished or skipped the first-time tour. True when not applicable.
    onboarded: bool = True


def me_for(user: User) -> Me:
    """The signed-in person as the browser sees it. The avatar URL carries a version for caching."""
    avatar = None
    if user.avatar_data and user.avatar_updated_at:
        avatar = f"/api/v1/account/avatar?v={int(user.avatar_updated_at.timestamp())}"
    return Me(
        email=user.email,
        auth_required=True,
        display_name=user.display_name,
        avatar_url=avatar,
        onboarded=user.onboarded_at is not None,
    )


def _set_cookie(response: Response, settings: Settings, token: str) -> None:
    response.set_cookie(
        cookie_name(settings),
        token,
        max_age=settings.session_days * 86400,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        path="/",
    )


def _clear_cookie(response: Response, settings: Settings) -> None:
    response.delete_cookie(
        cookie_name(settings),
        path="/",
        secure=settings.cookie_secure,
        httponly=True,
        samesite="lax",
    )


def _guard_origin(request: Request, settings: Settings) -> None:
    if not origin_allowed(request, settings):
        raise AppError(403, "FORBIDDEN", "Cross-site request blocked.")


@router.get("/config", response_model=AuthConfig, summary="What the sign-in page should offer")
def auth_config(settings: AppSettings) -> AuthConfig:
    return AuthConfig(
        auth_required=settings.auth_required, allow_registration=settings.allow_registration
    )


@router.post("/register", response_model=Me, status_code=201, summary="Create an account")
@limiter.limit(lambda: get_settings().auth_rate_limit)
def register(
    request: Request,
    response: Response,
    body: Credentials,
    session: SystemSession,
    settings: AppSettings,
) -> Me:
    _guard_origin(request, settings)
    if not settings.auth_required:
        raise AppError(404, "NOT_FOUND", "Accounts are not used in single-user mode.")
    if not settings.allow_registration:
        raise AppError(403, "REGISTRATION_CLOSED", "New sign-ups are turned off.")
    email = normalize_email(body.email)
    validate_credentials(email, body.password)
    if session.exec(select(User).where(User.email == email)).first() is not None:
        raise AppError(409, "EMAIL_TAKEN", "An account with this email already exists.")
    user = User(email=email, password_hash=hash_password(body.password))
    session.add(user)
    session.commit()
    session.refresh(user)
    _set_cookie(response, settings, start_session(session, user, settings))
    return me_for(user)


@router.post("/login", response_model=Me, summary="Sign in")
@limiter.limit(lambda: get_settings().auth_rate_limit)
def login(
    request: Request,
    response: Response,
    body: Credentials,
    session: SystemSession,
    settings: AppSettings,
) -> Me:
    _guard_origin(request, settings)
    if not settings.auth_required:
        raise AppError(404, "NOT_FOUND", "Sign-in is not used in single-user mode.")
    email = normalize_email(body.email)
    user = session.exec(select(User).where(User.email == email)).first()
    if user is None:
        burn_password_check(body.password)
    valid = (
        user is not None and user.is_active and verify_password(body.password, user.password_hash)
    )
    if not valid or user is None:
        raise AppError(401, "INVALID_CREDENTIALS", "Incorrect email or password.")
    _set_cookie(response, settings, start_session(session, user, settings))
    return me_for(user)


@router.post("/forgot-password", status_code=202, summary="Email a password reset link")
@limiter.limit(lambda: get_settings().auth_rate_limit)
def forgot_password(
    request: Request,
    body: ForgotPassword,
    background: BackgroundTasks,
    session: SystemSession,
    settings: AppSettings,
) -> dict[str, str]:
    """Always answers the same way, so the form cannot be used to find out who has an account."""
    _guard_origin(request, settings)
    if not settings.auth_required:
        raise AppError(404, "NOT_FOUND", "Accounts are not used in single-user mode.")
    # Used and expired links are of no further use, so every request tidies them away.
    session.execute(
        delete(PasswordReset).where(
            (col(PasswordReset.used_at).is_not(None)) | (col(PasswordReset.expires_at) < utcnow())
        )
    )
    session.commit()
    user = session.exec(select(User).where(User.email == normalize_email(body.email))).first()
    if user is not None and user.is_active:
        for old in session.exec(
            select(PasswordReset).where(
                PasswordReset.user_id == user.id,
                PasswordReset.used_at == None,  # noqa: E711
            )
        ).all():
            session.delete(old)
        token = secrets.token_urlsafe(32)
        session.add(
            PasswordReset(
                token_hash=token_hash(token),
                user_id=user.id,
                expires_at=utcnow() + timedelta(minutes=settings.password_reset_minutes),
            )
        )
        session.commit()
        # The address in the emailed link comes from PUBLIC_BASE_URL. The request's own Host header
        # is trusted only for plain-http local development (cookie_secure off), because a forged
        # Host header could otherwise point the link at another site.
        if settings.public_base_url:
            base = settings.public_base_url.rstrip("/")
        elif not settings.cookie_secure:
            base = str(request.base_url).rstrip("/")
        else:
            base = ""
        background.add_task(
            send_reset_email, settings, user.email, f"{base}/reset-password?token={token}"
        )
    return {"message": "If an account exists for that email, a reset link is on its way."}


@router.post("/reset-password", status_code=204, summary="Choose a new password from a reset link")
@limiter.limit(lambda: get_settings().auth_rate_limit)
def reset_password(
    request: Request,
    response: Response,
    body: ResetPassword,
    session: SystemSession,
    settings: AppSettings,
) -> Response:
    _guard_origin(request, settings)
    if not settings.auth_required:
        raise AppError(404, "NOT_FOUND", "Accounts are not used in single-user mode.")
    invalid = AppError(400, "INVALID_TOKEN", "This reset link is invalid or has expired.")
    row = session.get(PasswordReset, token_hash(body.token))
    if row is None or row.used_at is not None:
        raise invalid
    expires = row.expires_at if row.expires_at.tzinfo else row.expires_at.replace(tzinfo=UTC)
    if expires <= datetime.now(UTC):
        raise invalid
    user = session.get(User, row.user_id)
    if user is None or not user.is_active:
        raise invalid
    validate_credentials(user.email, body.password)
    user.password_hash = hash_password(body.password)
    row.used_at = utcnow()
    session.add(user)
    session.add(row)
    session.commit()
    # Anyone signed in with the old password is signed out.
    end_all_sessions(session, user.id)
    response.status_code = 204
    return response


@router.post("/logout", status_code=204, summary="Sign out")
def logout(
    request: Request, response: Response, session: SystemSession, settings: AppSettings
) -> Response:
    _guard_origin(request, settings)
    end_session(session, request.cookies.get(cookie_name(settings)))
    _clear_cookie(response, settings)
    response.status_code = 204
    return response


@router.get("/me", response_model=Me, summary="Who is signed in")
def me(request: Request, session: SystemSession, settings: AppSettings) -> Me:
    if not settings.auth_required:
        return Me(email="demo-user", auth_required=False)
    user = authenticate_request(session, request, settings)
    return me_for(user)


@router.delete("/me", status_code=204, summary="Delete your account and all of your data")
@limiter.limit("5/minute")
def delete_account(
    request: Request,
    response: Response,
    body: DeleteAccount,
    session: SystemSession,
    settings: AppSettings,
) -> Response:
    if not settings.auth_required:
        raise AppError(404, "NOT_FOUND", "Accounts are not used in single-user mode.")
    user = authenticate_request(session, request, settings)
    if not verify_password(body.password, user.password_hash):
        raise AppError(401, "INVALID_CREDENTIALS", "Incorrect password.")
    purge_tenant(session, user.id)
    for reset in session.exec(select(PasswordReset).where(PasswordReset.user_id == user.id)).all():
        session.delete(reset)
    end_all_sessions(session, user.id)
    session.delete(user)
    session.commit()
    _clear_cookie(response, settings)
    response.status_code = 204
    return response
