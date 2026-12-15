from collections import defaultdict
from datetime import datetime, timezone
from decimal import Decimal
from fastapi import APIRouter, Depends, Query
from pymongo.asynchronous.database import AsyncDatabase

from app.api.routes.auth import get_current_user
from app.database.mongodb import get_db
from app.services.finance import to_decimal

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/overview")
async def analytics_overview(
    start_date: str = Query(default=""),
    end_date: str = Query(default=""),
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> dict:
    query: dict = {"user_id": current_user["_id"]}
    if start_date or end_date:
        date_q: dict = {}
        if start_date:
            date_q["$gte"] = start_date
        if end_date:
            date_q["$lte"] = end_date
        query["invoice_date"] = date_q

    cursor = db.invoices.find(query).sort("created_at", -1)
    today = datetime.now(timezone.utc).date().isoformat()

    status_counts = {"draft": 0, "unpaid": 0, "partially_paid": 0, "paid": 0, "overdue": 0, "cancelled": 0}
    by_currency: dict[str, dict[str, Decimal]] = defaultdict(
        lambda: {"invoiced": Decimal("0.00"), "received": Decimal("0.00"), "outstanding": Decimal("0.00")}
    )
    client_totals: dict[str, Decimal] = defaultdict(lambda: Decimal("0.00"))
    service_counts: dict[str, int] = defaultdict(int)
    recent_invoices = []
    total_invoices = 0

    async for doc in cursor:
        total_invoices += 1
        st = doc.get("status", "draft")
        if st in {"unpaid", "partially_paid"} and doc.get("due_date") and doc["due_date"] < today:
            st = "overdue"
        status_counts[st] = status_counts.get(st, 0) + 1

        cur = doc.get("currency", "INR")
        if st != "cancelled":
            by_currency[cur]["invoiced"] += to_decimal(str(doc.get("grand_total", "0")))
            by_currency[cur]["received"] += to_decimal(str(doc.get("amount_paid", "0")))
            by_currency[cur]["outstanding"] += to_decimal(str(doc.get("balance_due", "0")))

        cname = doc.get("client_snapshot", {}).get("client_name") or "Unknown"
        if st != "cancelled":
            client_totals[cname] += to_decimal(str(doc.get("grand_total", "0")))

        for item in doc.get("line_items", []):
            name = item.get("item", "").strip()
            if name:
                service_counts[name] += 1

        if len(recent_invoices) < 5:
            recent_invoices.append(
                {
                    "id": str(doc["_id"]),
                    "invoice_number": doc["invoice_number"],
                    "client_name": cname,
                    "grand_total": str(doc.get("grand_total", "0.00")),
                    "currency": cur,
                    "status": st,
                    "invoice_date": doc.get("invoice_date", ""),
                }
            )

    return {
        "total_invoices": total_invoices,
        "status_counts": status_counts,
        "totals_by_currency": {
            c: {k: str(v) for k, v in vals.items()} for c, vals in by_currency.items()
        },
        "recent_invoices": recent_invoices,
        "top_clients": [
            {"client_name": k, "total": str(v)}
            for k, v in sorted(client_totals.items(), key=lambda x: x[1], reverse=True)[:5]
        ],
        "top_services": [
            {"service": k, "count": v}
            for k, v in sorted(service_counts.items(), key=lambda x: x[1], reverse=True)[:5]
        ],
    }


@router.get("/revenue")
async def analytics_revenue(
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> list[dict]:
    cursor = db.invoices.find({"user_id": current_user["_id"], "status": {"$ne": "cancelled"}})
    monthly: dict[tuple[str, str], Decimal] = defaultdict(lambda: Decimal("0.00"))
    async for doc in cursor:
        month = (doc.get("invoice_date") or "")[:7]
        cur = doc.get("currency", "INR")
        if month:
            monthly[(month, cur)] += to_decimal(str(doc.get("grand_total", "0")))
    return [
        {"month": m, "currency": c, "revenue": str(val)}
        for (m, c), val in sorted(monthly.items())
    ]


@router.get("/payments")
async def analytics_payments(
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> list[dict]:
    cursor = db.payments.find({"user_id": current_user["_id"]}).sort("payment_date", -1).limit(20)
    return [
        {
            "id": str(p["_id"]),
            "invoice_id": str(p["invoice_id"]),
            "amount": str(p["amount"]),
            "payment_date": p["payment_date"],
            "payment_method": p["payment_method"],
        }
        async for p in cursor
    ]
