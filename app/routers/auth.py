"""Sign up, sign in, sign out, and delete your account."""

from fastapi import APIRouter, Request, Response
from pydantic import BaseModel, Field
from sqlmodel import select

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
    validate_credentials,
    verify_password,
)
from app.config import Settings, get_settings
from app.deps import AppSettings, SystemSession
from app.errors import AppError
from app.limiter import limiter
from app.models import User
from app.tenancy import purge_tenant

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


class Credentials(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(max_length=256)


class DeleteAccount(BaseModel):
    password: str = Field(max_length=256)


class AuthConfig(BaseModel):
    auth_required: bool
    allow_registration: bool


class Me(BaseModel):
    email: str
    auth_required: bool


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
    return Me(email=user.email, auth_required=True)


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
    return Me(email=user.email, auth_required=True)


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
    return Me(email=user.email, auth_required=True)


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
    end_all_sessions(session, user.id)
    session.delete(user)
    session.commit()
    _clear_cookie(response, settings)
    response.status_code = 204
    return response
