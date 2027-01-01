# backend/app/services/receipt_pdf.py

from datetime import timezone
from decimal import Decimal, InvalidOperation
from io import BytesIO
from zoneinfo import ZoneInfo

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    HRFlowable,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)


TZ = ZoneInfo("Africa/Nairobi")


def _money(value) -> str:
    if value is None or value == "":
        amount = Decimal("0.00")
    else:
        try:
            amount = Decimal(str(value)).quantize(Decimal("0.01"))
        except (InvalidOperation, ValueError):
            amount = Decimal("0.00")
    return f"KES {amount:.2f}"


def _payment_label(method) -> str:
    return {
        "cash": "Cash",
        "mpesa": "M-Pesa",
        "credit": "Credit",
    }.get(
        str(method or "").lower(),
        str(method or "—").replace("_", " ").title(),
    )


def _customer_name(customer) -> str:
    if customer is None:
        return "Walk-in"
    return (
        getattr(customer, "full_name", None)
        or getattr(customer, "name", None)
        or "Walk-in"
    )


def _staff_name(staff) -> str:
    if staff is None:
        return "Unknown"
    return getattr(staff, "full_name", None) or getattr(staff, "name", None) or "Unknown"


def _sale_date(sale) -> str:
    created = getattr(sale, "created_at", None)
    if created is None:
        return "—"
    if created.tzinfo is None:
        created = created.replace(tzinfo=timezone.utc)
    return created.astimezone(TZ).strftime("%Y-%m-%d %H:%M")


def generate_receipt_pdf(
    sale,
    items,
    customer,
    org,
    branch,
    staff,
    cash_received=None,
    balance=None,
):
    """Return bytes of a single-page A4 PDF receipt."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=15 * mm,
        leftMargin=15 * mm,
        topMargin=15 * mm,
        bottomMargin=15 * mm,
        title=f"Receipt {sale.id}",
        author=getattr(org, "name", None) or "Azani SmartDuka",
    )

    base = getSampleStyleSheet()
    center = ParagraphStyle(
        "ReceiptCenter",
        parent=base["Normal"],
        alignment=1,
        fontSize=9,
        leading=12,
    )
    heading = ParagraphStyle(
        "ReceiptHeading",
        parent=base["Normal"],
        alignment=1,
        fontSize=15,
        leading=19,
        fontName="Helvetica-Bold",
        spaceAfter=2,
    )
    body = ParagraphStyle(
        "ReceiptBody",
        parent=base["Normal"],
        fontSize=9,
        leading=12,
    )

    story = [
        Paragraph(getattr(org, "name", None) or "Azani SmartDuka", heading),
        Paragraph(getattr(branch, "name", None) or "", center),
        Paragraph(
            " | ".join(
                part
                for part in [
                    getattr(org, "phone", None),
                    getattr(org, "email", None),
                ]
                if part
            ),
            center,
        ),
        Spacer(1, 6 * mm),
        Paragraph(
            f"RECEIPT #{sale.id}",
            ParagraphStyle(
                "ReceiptNumber",
                parent=base["Normal"],
                alignment=1,
                fontSize=13,
                leading=16,
                fontName="Helvetica-Bold",
            ),
        ),
        Paragraph(f"Date: {_sale_date(sale)}", center),
        Paragraph(f"Staff: {_staff_name(staff)}", center),
        Spacer(1, 3 * mm),
        HRFlowable(width="100%", thickness=1, color=colors.black),
        Spacer(1, 3 * mm),
    ]

    item_data = [["Item", "Qty", "Price", "Line Total"]]
    for item in items or []:
        stock = getattr(item, "stock", None)
        name = getattr(stock, "name", None) or "Unknown"
        quantity = item.quantity or 0
        unit_price = item.unit_price or 0
        line_total = (
            item.line_total
            if getattr(item, "line_total", None) is not None
            else quantity * unit_price
        )
        item_data.append(
            [
                Paragraph(str(name), body),
                str(quantity),
                _money(unit_price),
                _money(line_total),
            ]
        )

    items_table = Table(
        item_data,
        colWidths=[92 * mm, 18 * mm, 30 * mm, 30 * mm],
        repeatRows=1,
    )
    items_table.setStyle(
        TableStyle(
            [
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#e8e8e8")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 4),
                ("RIGHTPADDING", (0, 0), (-1, -1), 4),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ]
        )
    )

    story.extend(
        [
            items_table,
            Spacer(1, 3 * mm),
            HRFlowable(width="100%", thickness=1, color=colors.black),
            Spacer(1, 3 * mm),
        ]
    )

    payment = _payment_label(sale.payment_method)
    if sale.payment_reference:
        payment += f"  Ref: {sale.payment_reference}"

    summary = [
        Paragraph(f"<b>Total:</b> {_money(sale.total_amount)}", body),
        Paragraph(f"<b>Payment:</b> {payment}", body),
    ]
    if sale.payment_method == "cash":
        if cash_received is not None:
            summary.append(Paragraph(f"<b>Cash:</b> {_money(cash_received)}", body))
        if balance is not None:
            summary.append(Paragraph(f"<b>Change:</b> {_money(balance)}", body))
    summary.append(Paragraph(f"<b>Customer:</b> {_customer_name(customer)}", body))

    story.extend(summary)
    story.extend(
        [
            Spacer(1, 3 * mm),
            HRFlowable(width="100%", thickness=1, color=colors.black),
            Spacer(1, 3 * mm),
            Paragraph(
                "Thank you for shopping!",
                ParagraphStyle(
                    "Thanks",
                    parent=base["Normal"],
                    alignment=1,
                    fontSize=10,
                    leading=13,
                    fontName="Helvetica-Bold",
                ),
            ),
            Paragraph("Powered by Azani SmartDuka", center),
        ]
    )

    doc.build(story)
    return buffer.getvalue()