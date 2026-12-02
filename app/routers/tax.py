"""India tax estimate. Every figure is an estimate, not advice."""

from fastapi import APIRouter, Query

from app.deps import DbSession
from app.schemas import TaxResponse
from app.services.read import tax_report

router = APIRouter(prefix="/api/v1", tags=["tax"])


@router.get("/tax", response_model=TaxResponse, summary="FIFO tax estimate")
def tax(
    session: DbSession,
    fy: str | None = Query(
        default=None,
        pattern=r"^(FY )?\d{4}-\d{2}$",
        description="Financial year (April to March), such as FY 2024-25. Fills `selected_year`.",
    ),
) -> TaxResponse:
    return TaxResponse(**tax_report(session, fy))
