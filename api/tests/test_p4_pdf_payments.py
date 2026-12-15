from app.services.pdf_generator import generate_invoice_pdf


def test_generate_invoice_pdf_bytes():
    pdf_bytes = generate_invoice_pdf(
        {
            "invoice_number": "INV-2026-001",
            "invoice_date": "2026-12-14",
            "due_date": "2026-12-29",
            "currency": "INR",
            "business_snapshot": {"business_name": "CutCraft", "gstin": "27ABCDE1234F1Z5"},
            "client_snapshot": {"client_name": "Creator One", "state": "Maharashtra"},
            "line_items": [{"item": "YouTube Editing", "quantity": "2", "rate": "3000.00", "amount": "6000.00"}],
            "subtotal": "6000.00",
            "tax_details": {"gst_type": "cgst_sgst", "cgst": "540.00", "sgst": "540.00"},
            "grand_total": "7080.00",
            "amount_paid": "0.00",
            "balance_due": "7080.00",
            "notes": "Thank you for choosing our video editing services.",
        }
    )
    assert pdf_bytes.startswith(b"%PDF")
    assert len(pdf_bytes) > 1000
