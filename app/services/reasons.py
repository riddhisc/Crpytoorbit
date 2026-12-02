"""Structured resolution reasons for the review panel.

Resolving or ignoring an exception records a decision. For every type except DUPLICATE_TRADE it does
NOT change a transaction, the ledger, or the tax estimate; only the open/resolved status and the
match rate change. Each option says so in `effect`, so the UI never implies more than is true.

DUPLICATE_TRADE is the one real effect (see app/services/resolve.py):
* open or ignored: the second row stays out of the ledger and tax estimate (it is a duplicate export)
* resolved:        the second row is put back in (both trades were real)

Planned for a later phase (not built): an overrides table so a fix can change a transaction. See
docs/planned-overrides.md.
"""

from dataclasses import dataclass

NO_LEDGER_CHANGE = "Recorded as a note. Your imported records and tax numbers do not change."


@dataclass(frozen=True)
class Reason:
    code: str
    label: str
    status: str  # "resolved" | "ignored"
    effect: str
    changes_ledger: bool = False


def _note(code: str, label: str, status: str = "resolved") -> Reason:
    return Reason(code, label, status, NO_LEDGER_CHANGE)


_CATALOG: dict[str, list[Reason]] = {
    "UNMATCHED_WITHDRAWAL": [
        _note("sent_to_other_wallet", "Sent to another wallet of mine"),
        _note("transfer_lost", "Transfer was lost or sent in error"),
        _note("not_relevant", "Not relevant, ignore", "ignored"),
    ],
    "UNMATCHED_DEPOSIT": [
        _note("received_from_other_source", "Came from a source I have not imported"),
        _note("not_my_deposit", "Not mine, or a test transfer"),
        _note("not_relevant", "Not relevant, ignore", "ignored"),
    ],
    "NEGATIVE_BALANCE": [
        _note("earlier_buy_missing", "An earlier buy is missing from my files"),
        _note("quantity_is_correct", "The quantity is correct as imported"),
        _note("not_relevant", "Not relevant, ignore", "ignored"),
    ],
    "MISSING_FEE": [
        _note("fee_not_charged", "Fee not charged"),
        _note("fee_in_other_record", "Fee is recorded somewhere else"),
        _note("not_relevant", "Not relevant, ignore", "ignored"),
    ],
    "PRICE_DEVIATION": [
        _note("price_accepted", "Price accepted"),
        _note("price_was_wrong", "The price in my file is wrong"),
        _note("not_relevant", "Not relevant, ignore", "ignored"),
    ],
    "LARGE_TRANSFER_UNEXPLAINED": [
        _note("transfer_explained", "I know what this transfer is"),
        _note("transfer_lost", "Transfer was lost or sent in error"),
        _note("not_relevant", "Not relevant, ignore", "ignored"),
    ],
    "DUPLICATE_TRADE": [
        Reason(
            "both_trades_real",
            "Both trades are real",
            "resolved",
            "Puts the second trade back into your ledger and tax estimate.",
            changes_ledger=True,
        ),
        Reason(
            "duplicate_export",
            "Duplicate export, keep it out",
            "ignored",
            "Keeps the second trade out of your ledger and tax estimate.",
            changes_ledger=True,
        ),
    ],
}

_FALLBACK = [
    _note("reviewed", "Reviewed"),
    _note("not_relevant", "Not relevant, ignore", "ignored"),
]


def options_for(exception_type: str) -> list[Reason]:
    return list(_CATALOG.get(exception_type, _FALLBACK))


def find_option(exception_type: str, code: str) -> Reason | None:
    for option in options_for(exception_type):
        if option.code == code:
            return option
    return None
