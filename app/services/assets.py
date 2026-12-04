"""Display names for assets. Unknown tickers fall back to the ticker itself."""

ASSET_NAMES: dict[str, str] = {
    "BTC": "Bitcoin",
    "ETH": "Ethereum",
    "SOL": "Solana",
    "ADA": "Cardano",
    "DOGE": "Dogecoin",
    "XRP": "XRP",
    "USDT": "Tether",
    "USDC": "USD Coin",
    "BNB": "BNB",
    "MATIC": "Polygon",
    "DOT": "Polkadot",
    "LTC": "Litecoin",
    "TRX": "TRON",
    "SHIB": "Shiba Inu",
}


def asset_name(symbol: str) -> str:
    return ASSET_NAMES.get(symbol.upper(), symbol.upper())
