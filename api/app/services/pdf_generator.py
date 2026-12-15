import base64
from io import BytesIO
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Image, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


DARK_BG = colors.HexColor("#0B111E")
CARD_BG = colors.HexColor("#161E2E")
HEADER_BG = colors.HexColor("#131B2B")
EMERALD = colors.HexColor("#1FE098")
EMERALD_DARK_BG = colors.HexColor("#0D2B24")
SLATE_BORDER = colors.HexColor("#1F2937")
TEXT_WHITE = colors.HexColor("#F8FAFC")
TEXT_MUTED = colors.HexColor("#94A3B8")
TEXT_LIGHT = colors.HexColor("#CBD5E1")


def _decode_data_url(data_url: str) -> BytesIO | None:
    if not data_url or "," not in data_url:
        return None
    try:
        _, b64 = data_url.split(",", 1)
        return BytesIO(base64.b64decode(b64))
    except Exception:
        return None


def _draw_dark_background(canvas, doc):
    canvas.saveState()
    w, h = A4
    canvas.setFillColor(DARK_BG)
    canvas.rect(0, 0, w, h, fill=1, stroke=0)
    canvas.restoreState()


def generate_invoice_pdf(inv: dict) -> bytes:
    buf = BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=f"FrameBill_{inv.get('invoice_number', 'INVOICE')}",
    )

    styles = getSampleStyleSheet()
    normal = ParagraphStyle("FBNormal", parent=styles["Normal"], fontSize=9.5, leading=13, textColor=TEXT_WHITE)
    muted = ParagraphStyle("FBMuted", parent=styles["Normal"], fontSize=8.5, leading=12, textColor=TEXT_MUTED)
    emerald_style = ParagraphStyle("FBEmerald", parent=styles["Normal"], fontSize=8.5, leading=12, fontName="Helvetica-Bold", textColor=EMERALD)
    title_style = ParagraphStyle("FBTitle", parent=styles["Normal"], fontSize=24, leading=28, fontName="Helvetica-Bold", textColor=TEXT_WHITE, alignment=2)
    inv_no_style = ParagraphStyle("FBInvNo", parent=styles["Normal"], fontSize=9.5, leading=12, fontName="Helvetica-Bold", textColor=EMERALD, alignment=2)
    th_style = ParagraphStyle("FBTh", parent=styles["Normal"], fontSize=8.5, leading=11, fontName="Helvetica-Bold", textColor=DARK_BG)
    total_label_style = ParagraphStyle("FBTotalLbl", parent=styles["Normal"], fontSize=9, leading=12, fontName="Helvetica-Bold", textColor=DARK_BG)
    total_val_style = ParagraphStyle("FBTotalVal", parent=styles["Normal"], fontSize=11, leading=14, fontName="Helvetica-Bold", textColor=DARK_BG, alignment=2)

    biz = inv.get("business_snapshot", {})
    cli = inv.get("client_snapshot", {})
    currency = inv.get("currency", "INR")
    tax = inv.get("tax_details", {})
    agency_name = biz.get("business_name") or "Your Agency"
    project_title = inv.get("project_title") or "Creative Studio"
    invoice_number = inv.get("invoice_number", "INV-2026-001")

    elements = []

    # Top Header Banner
    left_banner = Paragraph(
        f"<b><font size='13' color='#F8FAFC'>{agency_name.upper()}</font></b><br/>"
        f"<font size='8' color='#1FE098'>{project_title.upper()}</font>",
        normal,
    )
    right_banner = [
        Paragraph("INVOICE", title_style),
        Paragraph(f"#{invoice_number}", inv_no_style),
    ]
    banner_table = Table([[left_banner, right_banner]], colWidths=[105 * mm, 73 * mm])
    banner_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), HEADER_BG),
        ("BOX", (0, 0), (-1, -1), 0.75, EMERALD),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12),
    ]))
    elements.append(banner_table)
    elements.append(Spacer(1, 5 * mm))

    # 3-Column Info Cards
    bill_lines = [
        "<font size='7.5' color='#94A3B8'><b>INVOICE TO</b></font>",
        f"<b><font size='10.5' color='#F8FAFC'>{cli.get('client_name', '')}</font></b>",
    ]
    if cli.get("company_name"):
        bill_lines.append(f"<font size='8.5' color='#CBD5E1'>{cli['company_name']}</font>")
    if cli.get("state"):
        bill_lines.append(f"<font size='8.5' color='#94A3B8'>{cli['state']}</font>")
    if cli.get("email"):
        bill_lines.append(f"<font size='8.5' color='#1FE098'>{cli['email']}</font>")

    details_lines = [
        "<font size='7.5' color='#94A3B8'><b>INVOICE DETAILS</b></font>",
        f"<font size='8.5' color='#94A3B8'>Invoice No:</font> <font size='8.5' color='#F8FAFC'><b>#{invoice_number}</b></font>",
        f"<font size='8.5' color='#94A3B8'>Issue Date:</font> <font size='8.5' color='#F8FAFC'><b>{inv.get('invoice_date', '—')}</b></font>",
    ]
    if inv.get("due_date"):
        details_lines.append(f"<font size='8.5' color='#94A3B8'>Due Date:</font> <font size='8.5' color='#F8FAFC'><b>{inv['due_date']}</b></font>")
    details_lines.append(f"<font size='8.5' color='#94A3B8'>Currency:</font> <font size='8.5' color='#1FE098'><b>{currency}</b></font>")

    due_card_lines = [
        "<font size='7.5' color='#1FE098'><b>TOTAL AMOUNT DUE</b></font>",
        f"<b><font size='15' color='#F8FAFC'>{currency} {inv.get('grand_total', 0):,.2f}</font></b>",
    ]
    if inv.get("due_date"):
        due_card_lines.append(f"<font size='7.5' color='#94A3B8'>Due by {inv['due_date']}</font>")

    cards_table = Table(
        [[
            Paragraph("<br/>".join(bill_lines), normal),
            Paragraph("<br/>".join(details_lines), normal),
            Paragraph("<br/>".join(due_card_lines), ParagraphStyle("FBDue", parent=normal, alignment=1)),
        ]],
        colWidths=[58 * mm, 60 * mm, 56 * mm],
    )
    cards_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (1, 0), CARD_BG),
        ("BACKGROUND", (2, 0), (2, 0), EMERALD_DARK_BG),
        ("BOX", (0, 0), (1, 0), 0.5, SLATE_BORDER),
        ("BOX", (2, 0), (2, 0), 0.75, EMERALD),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
    ]))
    elements.append(cards_table)
    elements.append(Spacer(1, 6 * mm))

    # Line Items Table (including Delivered Date)
    table_data = [[
        Paragraph("NO.", th_style),
        Paragraph("ITEM DESCRIPTION", th_style),
        Paragraph("DELIVERED", th_style),
        Paragraph("PRICE", ParagraphStyle("FBThR", parent=th_style, alignment=2)),
        Paragraph("QTY", ParagraphStyle("FBThR2", parent=th_style, alignment=2)),
        Paragraph("TOTAL", ParagraphStyle("FBThR3", parent=th_style, alignment=2)),
    ]]
    for idx, row in enumerate(inv.get("line_items", []), start=1):
        table_data.append([
            Paragraph(f"{idx:02d}", emerald_style),
            Paragraph(str(row.get("item", "")), normal),
            Paragraph(str(row.get("delivered_date", "") or "—"), muted),
            Paragraph(f"{currency} {float(row.get('rate', 0)):,.2f}", normal),
            Paragraph(f"{int(row.get('quantity', 0)):02d}", normal),
            Paragraph(f"<b>{currency} {float(row.get('amount', 0)):,.2f}</b>", normal),
        ])

    items_table = Table(table_data, colWidths=[12 * mm, 64 * mm, 26 * mm, 28 * mm, 16 * mm, 32 * mm])
    items_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), EMERALD),
        ("BACKGROUND", (0, 1), (-1, -1), CARD_BG),
        ("LINEBELOW", (0, 1), (-1, -1), 1.5, DARK_BG),
        ("ALIGN", (3, 1), (-1, -1), "RIGHT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
    ]))
    elements.append(items_table)
    elements.append(Spacer(1, 6 * mm))

    # Totals & Terms
    totals_rows = [[Paragraph("Sub Total", muted), Paragraph(f"{currency} {inv.get('subtotal', 0):,.2f}", normal)]]
    if tax.get("total_tax", 0) > 0:
        totals_rows.append([
            Paragraph(f"Tax ({tax.get('rate', 0)}%)", muted),
            Paragraph(f"{currency} {tax.get('total_tax', 0):,.2f}", normal),
        ])
    if inv.get("discount_amount", 0) > 0:
        totals_rows.append([
            Paragraph("Discount", muted),
            Paragraph(f"-{currency} {inv.get('discount_amount', 0):,.2f}", emerald_style),
        ])
    if inv.get("additional_fees", 0) > 0:
        totals_rows.append([
            Paragraph("Additional Fees", muted),
            Paragraph(f"{currency} {inv.get('additional_fees', 0):,.2f}", normal),
        ])

    totals_table = Table(totals_rows, colWidths=[40 * mm, 36 * mm])
    totals_table.setStyle(TableStyle([("ALIGN", (1, 0), (1, -1), "RIGHT"), ("TOPPADDING", (0, 0), (-1, -1), 2), ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]))

    grand_bar = Table(
        [[Paragraph("GRAND TOTAL", total_label_style), Paragraph(f"{currency} {inv.get('grand_total', 0):,.2f}", total_val_style)]],
        colWidths=[36 * mm, 40 * mm],
    )
    grand_bar.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), EMERALD),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
    ]))

    left_notes = []
    if inv.get("payment_terms"):
        terms_html = str(inv["payment_terms"]).replace("\n", "<br/>")
        left_notes.append(f"<font size='8' color='#F8FAFC'><b>TERMS & CONDITIONS</b></font><br/><font size='8' color='#94A3B8'>{terms_html}</font>")
    if inv.get("notes"):
        notes_html = str(inv["notes"]).replace("\n", "<br/>")
        left_notes.append(f"<font size='8' color='#F8FAFC'><b>NOTES</b></font><br/><font size='8' color='#94A3B8'>{notes_html}</font>")
    left_notes.append("<font size='8.5' color='#1FE098'><b>THANK YOU!</b></font>")

    bottom_grid = Table(
        [[Paragraph("<br/><br/>".join(left_notes), normal), [totals_table, Spacer(1, 2 * mm), grand_bar]]],
        colWidths=[100 * mm, 78 * mm],
    )
    bottom_grid.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP")]))
    elements.append(bottom_grid)

    # Signature
    sig_stream = _decode_data_url(inv.get("signature_data", ""))
    if sig_stream:
        elements.append(Spacer(1, 5 * mm))
        elements.append(Image(sig_stream, width=32 * mm, height=12 * mm, hAlign="RIGHT"))

    doc.build(elements, onFirstPage=_draw_dark_background, onLaterPages=_draw_dark_background)
    return buf.getvalue()
