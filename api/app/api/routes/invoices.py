import base64
from datetime import datetime, timezone
import re
from bson import Decimal128, ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
import httpx
from pydantic import BaseModel, EmailStr, Field
from pymongo import ReturnDocument
from pymongo.asynchronous.database import AsyncDatabase

from app.api.routes.auth import get_current_user
from app.core.config import settings
from app.database.mongodb import get_db
from app.schemas.invoice import InvoiceIn, InvoiceSettingsIn
from app.services.finance import calculate_invoice_totals, to_decimal
from app.services.pdf_generator import generate_invoice_pdf

router = APIRouter(tags=["invoices"])


def _serialize_invoice(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "user_id": str(doc["user_id"]),
        "invoice_number": doc["invoice_number"],
        "business_snapshot": doc.get("business_snapshot", {}),
        "client_snapshot": doc.get("client_snapshot", {}),
        "invoice_date": doc.get("invoice_date", ""),
        "due_date": doc.get("due_date", ""),
        "delivery_date": doc.get("delivery_date", ""),
        "expected_delivery_date": doc.get("expected_delivery_date", ""),
        "project_title": doc.get("project_title", ""),
        "project_description": doc.get("project_description", ""),
        "currency": doc.get("currency", "INR"),
        "exchange_rate_snapshot": doc.get("exchange_rate_snapshot", {}),
        "line_items": doc.get("line_items", []),
        "subtotal": str(doc.get("subtotal", "0.00")),
        "discount_type": doc.get("discount_type", "fixed"),
        "discount_value": str(doc.get("discount_value", "0.00")),
        "discount_amount": str(doc.get("discount_amount", "0.00")),
        "additional_fees": str(doc.get("additional_fees", "0.00")),
        "taxable_amount": str(doc.get("taxable_amount", "0.00")),
        "tax_details": doc.get("tax_details", {}),
        "grand_total": str(doc.get("grand_total", "0.00")),
        "amount_paid": str(doc.get("amount_paid", "0.00")),
        "balance_due": str(doc.get("balance_due", "0.00")),
        "payment_terms": doc.get("payment_terms", "Net 15"),
        "advance_percentage": str(doc.get("advance_percentage", "0")),
        "notes": doc.get("notes", ""),
        "signature_data": doc.get("signature_data", ""),
        "status": doc.get("status", "draft"),
        "created_at": doc["created_at"],
        "updated_at": doc["updated_at"],
    }


@router.get("/api/settings/invoice")
async def get_invoice_settings(
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> dict:
    doc = await db.invoice_settings.find_one({"user_id": current_user["_id"]})
    if not doc:
        return {
            "invoice_prefix": "INV-2026-",
            "default_notes": "Thank you for choosing our video editing services.",
            "default_payment_terms": "Net 15",
            "default_currency": "INR",
        }
    return {
        "invoice_prefix": doc.get("invoice_prefix", "INV-2026-"),
        "default_notes": doc.get("default_notes", ""),
        "default_payment_terms": doc.get("default_payment_terms", "Net 15"),
        "default_currency": doc.get("default_currency", "INR"),
    }


@router.put("/api/settings/invoice")
async def update_invoice_settings(
    body: InvoiceSettingsIn,
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> dict:
    await db.invoice_settings.update_one(
        {"user_id": current_user["_id"]},
        {"$set": {**body.model_dump(), "user_id": current_user["_id"]}},
        upsert=True,
    )
    return body.model_dump()


@router.post("/api/invoices", status_code=status.HTTP_201_CREATED)
async def create_invoice(
    body: InvoiceIn,
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> dict:
    client_oid = None
    client_doc = {}
    if body.client_id:
        try:
            client_oid = ObjectId(body.client_id)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid client ID")
        client_doc = await db.clients.find_one({"_id": client_oid, "user_id": current_user["_id"]})
        if not client_doc:
            raise HTTPException(status_code=404, detail="Client not found")
    else:
        client_doc = {"client_name": body.client_name.strip() or "Client"}

    biz_doc = await db.business_profiles.find_one({"user_id": current_user["_id"]}) or {}
    settings_doc = await db.invoice_settings.find_one({"user_id": current_user["_id"]}) or {}
    prefix = settings_doc.get("invoice_prefix", "INV-2026-")

    counter = await db.counters.find_one_and_update(
        {"user_id": current_user["_id"], "name": "invoice_number"},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    seq = counter["seq"] if counter else 1
    invoice_number = f"{prefix}{seq:03d}"

    try:
        totals = calculate_invoice_totals(
            [item.model_dump() for item in body.line_items],
            discount_type=body.discount_type,
            discount_value=body.discount_value,
            additional_fees=body.additional_fees,
            tax_mode=body.tax_mode,
            tax_rate=body.tax_rate,
            supplier_state=biz_doc.get("state", ""),
            client_state=client_doc.get("state", ""),
            gst_override=body.gst_override,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    now = datetime.now(timezone.utc)
    doc = {
        "user_id": current_user["_id"],
        "invoice_number": invoice_number,
        "client_id": client_oid,
        "business_snapshot": {
            "business_name": biz_doc.get("business_name", ""),
            "logo_url": biz_doc.get("logo_url", ""),
            "email": biz_doc.get("email", ""),
            "phone": biz_doc.get("phone", ""),
            "address": biz_doc.get("address", ""),
            "city": biz_doc.get("city", ""),
            "state": biz_doc.get("state", ""),
            "country": biz_doc.get("country", ""),
            "postal_code": biz_doc.get("postal_code", ""),
            "gstin": biz_doc.get("gstin", ""),
            "pan": biz_doc.get("pan", ""),
            "bank_details": biz_doc.get("bank_details", {}),
        },
        "client_snapshot": {
            "client_name": client_doc.get("client_name", ""),
            "company_name": client_doc.get("company_name", ""),
            "email": client_doc.get("email", ""),
            "phone": client_doc.get("phone", ""),
            "billing_address": client_doc.get("billing_address", ""),
            "city": client_doc.get("city", ""),
            "state": client_doc.get("state", ""),
            "country": client_doc.get("country", ""),
            "gstin": client_doc.get("gstin", ""),
        },
        "invoice_date": body.invoice_date,
        "due_date": body.due_date,
        "delivery_date": body.delivery_date,
        "expected_delivery_date": body.expected_delivery_date,
        "project_title": body.project_title,
        "project_description": body.project_description,
        "currency": body.currency,
        "exchange_rate_snapshot": {
            "rate": body.exchange_rate,
            "provider": body.exchange_rate_provider,
            "captured_at": now.isoformat(),
        },
        "line_items": totals["line_items"],
        "subtotal": Decimal128(totals["subtotal"]),
        "discount_type": body.discount_type,
        "discount_value": Decimal128(body.discount_value or "0"),
        "discount_amount": Decimal128(totals["discount_amount"]),
        "additional_fees": Decimal128(totals["additional_fees"]),
        "taxable_amount": Decimal128(totals["taxable_amount"]),
        "tax_details": totals["tax_details"],
        "grand_total": Decimal128(totals["grand_total"]),
        "amount_paid": Decimal128("0.00"),
        "balance_due": Decimal128(totals["grand_total"]),
        "payment_terms": body.payment_terms,
        "advance_percentage": body.advance_percentage,
        "notes": body.notes,
        "signature_data": body.signature_data,
        "status": body.status if body.status in {"draft", "unpaid"} else "draft",
        "created_at": now,
        "updated_at": now,
    }
    res = await db.invoices.insert_one(doc)
    doc["_id"] = res.inserted_id
    return _serialize_invoice(doc)


@router.get("/api/invoices/{invoice_id}")
async def get_invoice(
    invoice_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> dict:
    try:
        oid = ObjectId(invoice_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid invoice ID")
    doc = await db.invoices.find_one({"_id": oid, "user_id": current_user["_id"]})
    if not doc:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return _serialize_invoice(doc)


class PaymentIn(BaseModel):
    amount: str = Field(..., min_length=1)
    payment_date: str
    payment_method: str = "bank"
    transaction_reference: str = ""
    notes: str = ""


@router.get("/api/invoices")
async def list_invoices(
    q: str = Query(default=""),
    status_filter: str = Query(default="", alias="status"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> dict:
    query: dict = {"user_id": current_user["_id"]}
    if status_filter:
        query["status"] = status_filter
    if q.strip():
        escaped = re.escape(q.strip())
        query["$or"] = [
            {"invoice_number": {"$regex": escaped, "$options": "i"}},
            {"client_snapshot.client_name": {"$regex": escaped, "$options": "i"}},
            {"project_title": {"$regex": escaped, "$options": "i"}},
        ]
    total = await db.invoices.count_documents(query)
    cursor = db.invoices.find(query).sort("created_at", -1).skip((page - 1) * limit).limit(limit)
    today = datetime.now(timezone.utc).date().isoformat()
    items = []
    async for doc in cursor:
        item = _serialize_invoice(doc)
        if item["status"] in {"unpaid", "partially_paid"} and item["due_date"] and item["due_date"] < today:
            item["status"] = "overdue"
        items.append(item)
    return {"items": items, "total": total, "page": page, "limit": limit}


@router.get("/api/invoices/{invoice_id}/pdf")
async def download_invoice_pdf(
    invoice_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> Response:
    try:
        oid = ObjectId(invoice_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid invoice ID")
    doc = await db.invoices.find_one({"_id": oid, "user_id": current_user["_id"]})
    if not doc:
        raise HTTPException(status_code=404, detail="Invoice not found")
    serialized = _serialize_invoice(doc)
    pdf_bytes = generate_invoice_pdf(serialized)
    filename = f"FrameBill_{serialized['invoice_number']}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/api/invoices/{invoice_id}/duplicate", status_code=status.HTTP_201_CREATED)
async def duplicate_invoice(
    invoice_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> dict:
    try:
        oid = ObjectId(invoice_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid invoice ID")
    doc = await db.invoices.find_one({"_id": oid, "user_id": current_user["_id"]})
    if not doc:
        raise HTTPException(status_code=404, detail="Invoice not found")

    settings_doc = await db.invoice_settings.find_one({"user_id": current_user["_id"]}) or {}
    prefix = settings_doc.get("invoice_prefix", "INV-2026-")
    counter = await db.counters.find_one_and_update(
        {"user_id": current_user["_id"], "name": "invoice_number"},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    seq = counter["seq"] if counter else 1
    now = datetime.now(timezone.utc)
    new_doc = {
        **doc,
        "_id": ObjectId(),
        "invoice_number": f"{prefix}{seq:03d}",
        "status": "draft",
        "amount_paid": Decimal128("0.00"),
        "balance_due": doc["grand_total"],
        "created_at": now,
        "updated_at": now,
    }
    await db.invoices.insert_one(new_doc)
    return _serialize_invoice(new_doc)


@router.post("/api/invoices/{invoice_id}/cancel")
async def cancel_invoice(
    invoice_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> dict:
    try:
        oid = ObjectId(invoice_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid invoice ID")
    res = await db.invoices.update_one(
        {"_id": oid, "user_id": current_user["_id"]},
        {"$set": {"status": "cancelled", "updated_at": datetime.now(timezone.utc)}},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Invoice not found")
    doc = await db.invoices.find_one({"_id": oid, "user_id": current_user["_id"]})
    return _serialize_invoice(doc)


@router.delete("/api/invoices/{invoice_id}")
async def delete_invoice(
    invoice_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> dict[str, str]:
    try:
        oid = ObjectId(invoice_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid invoice ID")
    res = await db.invoices.delete_one({"_id": oid, "user_id": current_user["_id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return {"message": "Invoice deleted"}


@router.put("/api/invoices/{invoice_id}")
async def update_invoice(
    invoice_id: str,
    body: InvoiceIn,
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> dict:
    try:
        oid = ObjectId(invoice_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid invoice ID")
    existing = await db.invoices.find_one({"_id": oid, "user_id": current_user["_id"]})
    if not existing:
        raise HTTPException(status_code=404, detail="Invoice not found")

    totals = calculate_invoice_totals(
        [item.model_dump() for item in body.line_items],
        discount_type=body.discount_type,
        discount_value=body.discount_value,
        additional_fees=body.additional_fees,
        tax_mode=body.tax_mode,
        tax_rate=body.tax_rate,
        amount_paid=str(existing.get("amount_paid", "0")),
    )
    now = datetime.now(timezone.utc)
    client_snap = dict(existing.get("client_snapshot", {}))
    if body.client_name.strip():
        client_snap["client_name"] = body.client_name.strip()

    await db.invoices.update_one(
        {"_id": oid, "user_id": current_user["_id"]},
        {
            "$set": {
                "client_snapshot": client_snap,
                "invoice_date": body.invoice_date,
                "due_date": body.due_date,
                "project_title": body.project_title,
                "currency": body.currency,
                "line_items": totals["line_items"],
                "subtotal": Decimal128(totals["subtotal"]),
                "discount_type": body.discount_type,
                "discount_value": Decimal128(body.discount_value or "0"),
                "discount_amount": Decimal128(totals["discount_amount"]),
                "additional_fees": Decimal128(totals["additional_fees"]),
                "taxable_amount": Decimal128(totals["taxable_amount"]),
                "tax_details": totals["tax_details"],
                "grand_total": Decimal128(totals["grand_total"]),
                "balance_due": Decimal128(totals["balance_due"]),
                "payment_terms": body.payment_terms,
                "notes": body.notes,
                "signature_data": body.signature_data,
                "updated_at": now,
            }
        },
    )
    updated = await db.invoices.find_one({"_id": oid, "user_id": current_user["_id"]})
    return _serialize_invoice(updated)


@router.get("/api/invoices/{invoice_id}/payments")
async def list_payments(
    invoice_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> list[dict]:
    try:
        oid = ObjectId(invoice_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid invoice ID")
    cursor = db.payments.find({"invoice_id": oid, "user_id": current_user["_id"]}).sort("payment_date", -1)
    return [
        {
            "id": str(p["_id"]),
            "amount": str(p["amount"]),
            "payment_date": p["payment_date"],
            "payment_method": p["payment_method"],
            "transaction_reference": p.get("transaction_reference", ""),
            "notes": p.get("notes", ""),
        }
        async for p in cursor
    ]


@router.post("/api/invoices/{invoice_id}/payments", status_code=status.HTTP_201_CREATED)
async def record_payment(
    invoice_id: str,
    body: PaymentIn,
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> dict:
    try:
        oid = ObjectId(invoice_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid invoice ID")
    inv = await db.invoices.find_one({"_id": oid, "user_id": current_user["_id"]})
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    pay_amt = to_decimal(body.amount)
    if pay_amt <= 0:
        raise HTTPException(status_code=400, detail="Payment amount must be positive")

    grand_total = to_decimal(str(inv.get("grand_total", "0")))
    prev_paid = to_decimal(str(inv.get("amount_paid", "0")))
    new_paid = prev_paid + pay_amt
    new_balance = max(to_decimal("0"), grand_total - new_paid)
    new_status = "paid" if new_balance == 0 else "partially_paid"

    now = datetime.now(timezone.utc)
    await db.payments.insert_one(
        {
            "user_id": current_user["_id"],
            "invoice_id": oid,
            "amount": Decimal128(str(pay_amt)),
            "payment_date": body.payment_date,
            "payment_method": body.payment_method,
            "transaction_reference": body.transaction_reference,
            "notes": body.notes,
            "created_at": now,
        }
    )
    await db.invoices.update_one(
        {"_id": oid, "user_id": current_user["_id"]},
        {
            "$set": {
                "amount_paid": Decimal128(str(new_paid)),
                "balance_due": Decimal128(str(new_balance)),
                "status": new_status,
                "updated_at": now,
            }
        },
    )
    updated = await db.invoices.find_one({"_id": oid, "user_id": current_user["_id"]})
    return _serialize_invoice(updated)


class EmailInvoiceIn(BaseModel):
    recipient_email: EmailStr
    subject: str = Field(..., min_length=1, max_length=200)
    message: str = ""


@router.post("/api/invoices/{invoice_id}/email")
async def email_invoice(
    invoice_id: str,
    body: EmailInvoiceIn,
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> dict[str, str]:
    if not settings.BREVO_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Email service (BREVO_API_KEY) is not configured.",
        )
    try:
        oid = ObjectId(invoice_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid invoice ID")
    doc = await db.invoices.find_one({"_id": oid, "user_id": current_user["_id"]})
    if not doc:
        raise HTTPException(status_code=404, detail="Invoice not found")

    serialized = _serialize_invoice(doc)
    pdf_b64 = base64.b64encode(generate_invoice_pdf(serialized)).decode("ascii")
    payload = {
        "sender": {"email": settings.EMAIL_SENDER, "name": "FrameBill"},
        "to": [{"email": body.recipient_email}],
        "subject": body.subject,
        "textContent": body.message or f"Please find attached invoice {serialized['invoice_number']}.",
        "attachment": [{"content": pdf_b64, "name": f"FrameBill_{serialized['invoice_number']}.pdf"}],
    }
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(
            "https://api.brevo.com/v3/smtp/email",
            headers={"api-key": settings.BREVO_API_KEY, "Content-Type": "application/json"},
            json=payload,
        )
        if resp.status_code >= 400:
            raise HTTPException(status_code=502, detail=f"Brevo error: {resp.text}")
    return {"status": "sent", "recipient": body.recipient_email}
