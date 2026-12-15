from datetime import datetime, timezone
from decimal import Decimal
import httpx
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from pymongo.asynchronous.database import AsyncDatabase

from app.api.routes.auth import get_current_user
from app.core.config import settings
from app.database.mongodb import get_db
from app.services.finance import to_decimal

router = APIRouter(prefix="/api/currency", tags=["currency"])

SUPPORTED_CURRENCIES = ["INR", "USD", "EUR", "GBP", "AED", "CAD", "AUD", "SGD"]


class ConvertRequest(BaseModel):
    amount: str
    rate: str


@router.get("/rates")
async def get_rates(
    base: str = Query(default="INR"),
    refresh: bool = Query(default=False),
    _user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> dict:
    base = base.upper()
    if base not in SUPPORTED_CURRENCIES:
        raise HTTPException(status_code=400, detail="Unsupported currency")

    cached = await db.exchange_rates.find_one({"base_currency": base, "target_currency": "ALL"})
    if cached and not refresh:
        return {
            "base": base,
            "rates": cached["rates"],
            "provider": cached["provider"],
            "fetched_at": cached["fetched_at"],
            "is_cached": True,
        }

    if settings.EXCHANGE_RATE_API_KEY:
        url = f"https://v6.exchangerate-api.com/v6/{settings.EXCHANGE_RATE_API_KEY}/latest/{base}"
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get(url)
                resp.raise_for_status()
                data = resp.json()
            if data.get("result") == "success":
                filtered = {c: str(data["conversion_rates"][c]) for c in SUPPORTED_CURRENCIES if c in data["conversion_rates"]}
                now = datetime.now(timezone.utc).isoformat()
                await db.exchange_rates.update_one(
                    {"base_currency": base, "target_currency": "ALL"},
                    {"$set": {"rates": filtered, "provider": "exchangerate-api", "fetched_at": now}},
                    upsert=True,
                )
                return {"base": base, "rates": filtered, "provider": "exchangerate-api", "fetched_at": now, "is_cached": False}
        except Exception:
            if cached:
                return {
                    "base": base,
                    "rates": cached["rates"],
                    "provider": cached["provider"],
                    "fetched_at": cached["fetched_at"],
                    "is_cached": True,
                    "warning": "Live fetch failed; returning last cached rates.",
                }

    return {
        "base": base,
        "rates": {c: "1" if c == base else "" for c in SUPPORTED_CURRENCIES},
        "provider": "manual",
        "fetched_at": None,
        "is_cached": False,
        "warning": "ExchangeRate-API key not configured. Enter rate manually.",
    }


@router.post("/convert")
async def convert_currency(body: ConvertRequest, _user: dict = Depends(get_current_user)) -> dict[str, str]:
    amount = to_decimal(body.amount)
    rate = Decimal(str(body.rate or "1"))
    converted = (amount * rate).quantize(Decimal("0.01"))
    return {"converted_amount": str(converted)}
