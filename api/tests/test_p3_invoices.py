from app.services.finance import calculate_invoice_totals


def test_gst_cgst_sgst_same_state():
    res = calculate_invoice_totals(
        line_items=[
            {"item": "YouTube Editing", "quantity": "2", "rate": "3000"},
            {"item": "Reels Editing", "quantity": "5", "rate": "500"},
        ],
        discount_type="fixed",
        discount_value="500",
        additional_fees="0",
        tax_mode="gst",
        tax_rate="18",
        supplier_state="Maharashtra",
        client_state="Maharashtra",
    )
    assert res["subtotal"] == "8500.00"
    assert res["taxable_amount"] == "8000.00"
    assert res["tax_details"]["gst_type"] == "cgst_sgst"
    assert res["tax_details"]["cgst"] == "720.00"
    assert res["tax_details"]["sgst"] == "720.00"
    assert res["grand_total"] == "9440.00"


def test_gst_igst_different_state():
    res = calculate_invoice_totals(
        line_items=[{"item": "Color Grading", "quantity": "1", "rate": "1500"}],
        tax_mode="gst",
        tax_rate="18",
        supplier_state="Maharashtra",
        client_state="Karnataka",
    )
    assert res["tax_details"]["gst_type"] == "igst"
    assert res["tax_details"]["igst"] == "270.00"
    assert res["grand_total"] == "1770.00"
