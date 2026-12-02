"""Endpoints added for the Orbit Ledger screens. Existing routes are unchanged."""

from fastapi import APIRouter, File, Query, Request, UploadFile

from app.deps import Actor, AppSettings, DbSession
from app.errors import AppError
from app.limiter import limiter
from app.routers.imports import _check_upload
from app.schemas import (
    AssetDetail,
    ConnectionsResponse,
    HoldingsResponse,
    ImportPreview,
    MatchRate,
    MatchSnapshotOut,
)
from app.services.insights import asset_detail, connections, holdings_summary
from app.services.preview import preview_files
from app.services.snapshots import current_rate, history

router = APIRouter(prefix="/api/v1", tags=["desk"])

FY_QUERY = Query(
    default=None,
    pattern=r"^(FY )?\d{4}-\d{2}$",
    description="Financial year, April to March, such as FY 2024-25. Defaults to the latest.",
)


@router.get("/holdings", response_model=HoldingsResponse, summary="Holdings with open exceptions")
def get_holdings(session: DbSession, fy: str | None = FY_QUERY) -> HoldingsResponse:
    """Per asset: reconciled balance, open-exception count, and estimated tax for one year."""
    return HoldingsResponse(**holdings_summary(session, fy))


@router.get(
    "/assets/{asset}", response_model=AssetDetail, summary="FIFO lots and sales for an asset"
)
def get_asset(asset: str, session: DbSession) -> AssetDetail:
    """Purchase lots with remaining quantity, and each sale with the lots it consumed."""
    return AssetDetail(**asset_detail(session, asset))


@router.get("/match-rate", response_model=MatchRate, summary="Match rate and its history")
def get_match_rate(session: DbSession, limit: int = Query(default=30, ge=1, le=200)) -> MatchRate:
    """Headline = 100 minus the share of imported records in open exceptions. History has one
    reading per reconcile run, oldest first."""
    rate = current_rate(session)
    return MatchRate(
        records_matched_pct=rate["records_matched_pct"],
        transfers_matched_pct=rate["transfers_matched_pct"],
        total_records=int(rate["total_records"]),
        records_in_open_exceptions=int(rate["records_in_open_exceptions"]),
        open_exceptions=int(rate["open_exceptions"]),
        history=[MatchSnapshotOut.model_validate(row) for row in history(session, limit)],
    )


@router.get("/connections", response_model=ConnectionsResponse, summary="Connector status")
def get_connections(session: DbSession) -> ConnectionsResponse:
    return ConnectionsResponse(**connections(session))


@router.post(
    "/imports/preview",
    response_model=ImportPreview,
    summary="Dry-run an import. Nothing is saved.",
)
@limiter.limit("60/minute")
async def preview_import(
    request: Request,
    session: DbSession,
    settings: AppSettings,
    _actor: Actor,
    files: list[UploadFile] = File(...),
) -> ImportPreview:
    payloads: list[tuple[str, bytes]] = []
    for upload in files:
        content = await upload.read()
        _check_upload(upload, content, settings.max_upload_bytes)
        payloads.append((upload.filename or "upload.csv", content))
    if not payloads:
        raise AppError(422, "VALIDATION_ERROR", "Attach at least one file.")
    return ImportPreview(**preview_files(session, payloads))
