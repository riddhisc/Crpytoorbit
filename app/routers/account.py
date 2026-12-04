"""Profile, avatar and password for the signed-in person."""

from fastapi import APIRouter, Request, Response
from pydantic import BaseModel, Field

from app.auth import (
    authenticate_request,
    end_all_sessions,
    hash_password,
    start_session,
    validate_credentials,
    verify_password,
)
from app.deps import AppSettings, SystemSession
from app.errors import AppError
from app.limiter import limiter
from app.models import User, utcnow
from app.routers.auth import Me, _set_cookie, me_for

router = APIRouter(prefix="/api/v1/account", tags=["account"])

MAX_AVATAR_BYTES = 512 * 1024


class ProfileUpdate(BaseModel):
    display_name: str | None = Field(default=None, max_length=80)


class PasswordChange(BaseModel):
    current_password: str = Field(max_length=256)
    new_password: str = Field(max_length=256)


def _signed_in(request: Request, session: SystemSession, settings: AppSettings) -> User:
    if not settings.auth_required:
        raise AppError(404, "NOT_FOUND", "Accounts are not used in single-user mode.")
    return authenticate_request(session, request, settings)


def _sniff_image(data: bytes) -> str | None:
    """The image type from the file's own first bytes, never from what the browser claims."""
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


@router.patch("/profile", response_model=Me, summary="Change your display name")
def update_profile(
    request: Request, body: ProfileUpdate, session: SystemSession, settings: AppSettings
) -> Me:
    user = _signed_in(request, session, settings)
    name = " ".join((body.display_name or "").split())
    user.display_name = name or None
    session.add(user)
    session.commit()
    session.refresh(user)
    return me_for(user)


@router.post("/password", response_model=Me, summary="Change your password")
@limiter.limit("5/minute")
def change_password(
    request: Request,
    response: Response,
    body: PasswordChange,
    session: SystemSession,
    settings: AppSettings,
) -> Me:
    user = _signed_in(request, session, settings)
    if not verify_password(body.current_password, user.password_hash):
        raise AppError(401, "INVALID_CREDENTIALS", "Your current password is not correct.")
    validate_credentials(user.email, body.new_password)
    if body.new_password == body.current_password:
        raise AppError(422, "VALIDATION_ERROR", "Choose a password you are not already using.")
    user.password_hash = hash_password(body.new_password)
    session.add(user)
    session.commit()
    # Everywhere else is signed out; this browser gets a fresh sign-in so the person stays here.
    end_all_sessions(session, user.id)
    _set_cookie(response, settings, start_session(session, user, settings))
    return me_for(user)


@router.put("/avatar", response_model=Me, summary="Set your profile picture (PNG, JPEG or WebP)")
async def set_avatar(request: Request, session: SystemSession, settings: AppSettings) -> Me:
    user = _signed_in(request, session, settings)
    declared = request.headers.get("content-length")
    if declared and declared.isdigit() and int(declared) > MAX_AVATAR_BYTES:
        raise AppError(413, "TOO_LARGE", "Pick a smaller picture (under 512 KB).")
    data = await request.body()
    if len(data) > MAX_AVATAR_BYTES:
        raise AppError(413, "TOO_LARGE", "Pick a smaller picture (under 512 KB).")
    mime = _sniff_image(data)
    if mime is None:
        raise AppError(422, "VALIDATION_ERROR", "Use a PNG, JPEG or WebP picture.")
    user.avatar_mime = mime
    user.avatar_data = data
    user.avatar_updated_at = utcnow()
    session.add(user)
    session.commit()
    session.refresh(user)
    return me_for(user)


@router.delete("/avatar", response_model=Me, summary="Remove your profile picture")
def remove_avatar(request: Request, session: SystemSession, settings: AppSettings) -> Me:
    user = _signed_in(request, session, settings)
    user.avatar_mime = None
    user.avatar_data = None
    user.avatar_updated_at = None
    session.add(user)
    session.commit()
    session.refresh(user)
    return me_for(user)


@router.get("/avatar", summary="Your profile picture")
def get_avatar(request: Request, session: SystemSession, settings: AppSettings) -> Response:
    user = _signed_in(request, session, settings)
    if not user.avatar_data or not user.avatar_mime:
        raise AppError(404, "NOT_FOUND", "No profile picture.")
    return Response(
        content=user.avatar_data,
        media_type=user.avatar_mime,
        headers={
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, max-age=86400",
            "Content-Security-Policy": "default-src 'none'",
        },
    )


@router.post(
    "/onboarding", response_model=Me, summary="Mark the first-time tour as finished or skipped"
)
def finish_onboarding(request: Request, session: SystemSession, settings: AppSettings) -> Me:
    user = _signed_in(request, session, settings)
    if user.onboarded_at is None:
        user.onboarded_at = utcnow()
        session.add(user)
        session.commit()
        session.refresh(user)
    return me_for(user)
