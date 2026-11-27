"""FastAPI dependencies: database sessions that belong to a user, settings, and the audit actor."""

from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, Request
from sqlmodel import Session

from app.auth import authenticate_request
from app.config import Settings, get_settings
from app.db import get_engine, get_session
from app.tenancy import ACTOR_KEY, LOCAL_USER_ID, TENANT_KEY


def settings_dep() -> Settings:
    return get_settings()


def db_session(
    request: Request, settings: Annotated[Settings, Depends(settings_dep)]
) -> Iterator[Session]:
    """A session limited to the signed-in user's rows.

    With AUTH_REQUIRED=false there is exactly one local user and no sign-in, for local use and tests.
    """
    with Session(get_engine()) as session:
        if settings.auth_required:
            user = authenticate_request(session, request, settings)
            session.info[TENANT_KEY] = user.id
            session.info[ACTOR_KEY] = user.email
        else:
            session.info[TENANT_KEY] = LOCAL_USER_ID
            session.info[ACTOR_KEY] = "demo-user"
        yield session


def system_session_dep() -> Iterator[Session]:
    yield from get_session()


def actor_dep(session: Annotated[Session, Depends(db_session)]) -> str:
    return str(session.info.get(ACTOR_KEY, "demo-user"))


DbSession = Annotated[Session, Depends(db_session)]
SystemSession = Annotated[Session, Depends(system_session_dep)]
AppSettings = Annotated[Settings, Depends(settings_dep)]
Actor = Annotated[str, Depends(actor_dep)]
