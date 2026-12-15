from decimal import Decimal, ROUND_HALF_UP
from typing import Any

TWO_PLACES = Decimal("0.01")


def to_decimal(value: Any) -> Decimal:
    if isinstance(value, Decimal):
        return value.quantize(TWO_PLACES, rounding=ROUND_HALF_UP)
    return Decimal(str(value or "0")).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def calculate_invoice_totals(
    line_items: list[dict],
    discount_type: str = "fixed",
    discount_value: Any = "0",
    additional_fees: Any = "0",
    tax_mode: str = "none",
    tax_rate: Any = "0",
    supplier_state: str = "",
    client_state: str = "",
    gst_override: str = "",
    amount_paid: Any = "0",
) -> dict[str, Any]:
    computed_items = []
    subtotal = Decimal("0.00")

    for row in line_items:
        qty = to_decimal(row.get("quantity", "0"))
        rate = to_decimal(row.get("rate", "0"))
        if qty < 0 or rate < 0:
            raise ValueError("Quantity and rate must be non-negative")
        amount = (qty * rate).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)
        subtotal += amount
        computed_items.append(
            {
                "item": str(row.get("item", "")).strip(),
                "delivered_date": str(row.get("delivered_date", "")).strip(),
                "quantity": str(qty),
                "rate": str(rate),
                "amount": str(amount),
            }
        )

    disc_val = to_decimal(discount_value)
    if discount_type == "percent":
        discount_amount = (subtotal * disc_val / Decimal("100")).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)
    else:
        discount_amount = disc_val
    if discount_amount < 0:
        discount_amount = Decimal("0.00")
    if discount_amount > subtotal:
        discount_amount = subtotal

    fees = max(Decimal("0.00"), to_decimal(additional_fees))
    taxable_amount = max(Decimal("0.00"), subtotal - discount_amount + fees)

    rate_pct = max(Decimal("0.00"), to_decimal(tax_rate))
    cgst = Decimal("0.00")
    sgst = Decimal("0.00")
    igst = Decimal("0.00")
    tax_amount = Decimal("0.00")
    gst_type = "none"

    if tax_mode == "gst" and rate_pct > 0:
        same_state = bool(supplier_state and client_state and supplier_state.strip().lower() == client_state.strip().lower())
        if gst_override == "igst" or (gst_override != "cgst_sgst" and not same_state):
            gst_type = "igst"
            igst = (taxable_amount * rate_pct / Decimal("100")).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)
            tax_amount = igst
        else:
            gst_type = "cgst_sgst"
            half_rate = rate_pct / Decimal("2")
            cgst = (taxable_amount * half_rate / Decimal("100")).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)
            sgst = (taxable_amount * half_rate / Decimal("100")).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)
            tax_amount = cgst + sgst
    elif tax_mode == "custom" and rate_pct > 0:
        gst_type = "custom"
        tax_amount = (taxable_amount * rate_pct / Decimal("100")).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)

    grand_total = (taxable_amount + tax_amount).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)
    paid = max(Decimal("0.00"), to_decimal(amount_paid))
    balance_due = max(Decimal("0.00"), (grand_total - paid).quantize(TWO_PLACES, rounding=ROUND_HALF_UP))

    return {
        "line_items": computed_items,
        "subtotal": str(subtotal),
        "discount_amount": str(discount_amount),
        "additional_fees": str(fees),
        "taxable_amount": str(taxable_amount),
        "tax_details": {
            "mode": tax_mode,
            "gst_type": gst_type,
            "rate": str(rate_pct),
            "cgst": str(cgst),
            "sgst": str(sgst),
            "igst": str(igst),
            "total_tax": str(tax_amount),
        },
        "grand_total": str(grand_total),
        "amount_paid": str(paid),
        "balance_due": str(balance_due),
    }
