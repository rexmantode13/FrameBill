from datetime import datetime
from pydantic import BaseModel, Field


class LineItemIn(BaseModel):
    item: str = Field(..., min_length=1, max_length=250)
    delivered_date: str = ""
    quantity: str = "1"
    rate: str = "0"


class InvoiceIn(BaseModel):
    client_id: str = ""
    client_name: str = ""
    invoice_date: str
    due_date: str
    delivery_date: str = ""
    expected_delivery_date: str = ""
    project_title: str = ""
    project_description: str = ""
    currency: str = "INR"
    exchange_rate: str = "1"
    exchange_rate_provider: str = "manual"
    line_items: list[LineItemIn] = Field(..., min_length=1)
    discount_type: str = "fixed"
    discount_value: str = "0"
    additional_fees: str = "0"
    tax_mode: str = "none"
    tax_rate: str = "0"
    gst_override: str = ""
    payment_terms: str = "Net 15"
    advance_percentage: str = "0"
    notes: str = ""
    signature_data: str = ""
    status: str = "draft"


class InvoiceSettingsIn(BaseModel):
    invoice_prefix: str = "INV-2026-"
    default_notes: str = "Thank you for choosing our video editing services."
    default_payment_terms: str = "Net 15"
    default_currency: str = "INR"
