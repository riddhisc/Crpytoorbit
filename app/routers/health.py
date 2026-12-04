"""Liveness, readiness, and Prometheus metrics."""

from fastapi import APIRouter
from fastapi.responses import PlainTextResponse
from sqlalchemy import text

from app.db import head_revision
from app.deps import SystemSession
from app.errors import AppError
from app.metrics import render_metrics
from app.schemas import HealthOut, ReadyOut

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthOut, summary="Liveness")
def health() -> HealthOut:
    return HealthOut(status="ok")


@router.get("/ready", response_model=ReadyOut, summary="Database and migrations")
def ready(session: SystemSession) -> ReadyOut:
    try:
        session.execute(text("SELECT 1"))
        revision = session.execute(text("SELECT version_num FROM alembic_version")).scalar()
    except Exception as exc:  # noqa: BLE001
        raise AppError(503, "NOT_READY", "Database is not ready.", {"reason": str(exc)}) from exc
    if revision != head_revision():
        raise AppError(503, "NOT_READY", "Migrations are not at head.", {"revision": revision})
    return ReadyOut(status="ready", revision=str(revision))


@router.get("/metrics", summary="Prometheus metrics", response_class=PlainTextResponse)
def metrics(session: SystemSession) -> PlainTextResponse:
    return PlainTextResponse(render_metrics(session), media_type="text/plain; version=0.0.4")
