"""Database engine, sessions, and Alembic bootstrap."""

from collections.abc import Iterator
from functools import lru_cache
from pathlib import Path

from sqlalchemy.engine import Engine
from sqlmodel import Session, create_engine

from app.config import get_settings
from app.tenancy import ACTOR_KEY, LOCAL_USER_ID, TENANT_KEY

_engine: Engine | None = None


def _prepare_url(url: str) -> str:
    if url.startswith("sqlite:///./"):
        Path("data").mkdir(parents=True, exist_ok=True)
    return url


def get_engine() -> Engine:
    global _engine
    if _engine is None:
        _prepare_url(get_settings().database_url)
        url = get_settings().sqlalchemy_url
        connect_args = {"check_same_thread": False} if url.startswith("sqlite") else {}
        _engine = create_engine(url, connect_args=connect_args, pool_pre_ping=True)
    return _engine


def reset_engine() -> None:
    global _engine
    if _engine is not None:
        _engine.dispose()
    _engine = None


def get_session() -> Iterator[Session]:
    """An unscoped session. Only for health checks and sign-in, never for a person's data."""
    with Session(get_engine()) as session:
        yield session


def system_session() -> Session:
    """An unscoped session for code that spans users, such as sign-in lookups."""
    return Session(get_engine())


def session_scope(user_id: str = LOCAL_USER_ID) -> Session:
    """A session limited to one user's rows. The default is the single local user, which is what
    the command line and single-user mode use."""
    session = Session(get_engine())
    session.info[TENANT_KEY] = user_id
    session.info[ACTOR_KEY] = "demo-user" if user_id == LOCAL_USER_ID else user_id
    return session


def run_migrations() -> None:
    from alembic import command
    from alembic.config import Config

    if get_settings().database_url.startswith("sqlite:///./"):
        Path("data").mkdir(parents=True, exist_ok=True)
    cfg = Config(str(Path(__file__).resolve().parent.parent / "alembic.ini"))
    command.upgrade(cfg, "head")


_ALEMBIC_DIR = Path(__file__).resolve().parent.parent / "alembic"


@lru_cache
def head_revision() -> str:
    """The newest migration in the alembic/versions folder.

    Read from the migration scripts, so adding a migration never needs a second edit for /ready.
    """
    from alembic.config import Config
    from alembic.script import ScriptDirectory

    cfg = Config(str(_ALEMBIC_DIR.parent / "alembic.ini"))
    cfg.set_main_option("script_location", str(_ALEMBIC_DIR))
    head = ScriptDirectory.from_config(cfg).get_current_head()
    if head is None:
        raise RuntimeError("No Alembic migrations were found.")
    return str(head)
