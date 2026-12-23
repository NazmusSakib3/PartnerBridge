import io
import os
from pathlib import Path

from django.conf import settings
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

from .models import Invoice


def render_invoice_pdf_bytes(invoice: Invoice) -> bytes:
    buffer = io.BytesIO()
    c = canvas.Canvas(buffer, pagesize=letter)
    _, height = letter
    y = height - 72

    c.setFont("Helvetica-Bold", 16)
    c.drawString(72, y, "PartnerBridge Invoice")
    y -= 36

    c.setFont("Helvetica", 11)
    lines = [
        f"Invoice #: {invoice.number}",
        f"Order: {invoice.order.reference}",
        f"Partner: {invoice.partner_organization.name}",
        f"Status: {invoice.status}",
        f"Amount: {invoice.amount}",
        f"Issued: {invoice.issued_at or '—'}",
    ]
    for line in lines:
        c.drawString(72, y, line)
        y -= 18

    y -= 12
    c.setFont("Helvetica-Bold", 11)
    c.drawString(72, y, "Line items")
    y -= 18
    c.setFont("Helvetica", 10)
    for line in invoice.order.lines.select_related("product"):
        c.drawString(
            72,
            y,
            f"{line.product.sku} x{line.quantity} @ {line.unit_price} = {line.line_total}",
        )
        y -= 14
        if y < 72:
            c.showPage()
            y = height - 72

    c.showPage()
    c.save()
    return buffer.getvalue()


def generate_invoice_pdf(invoice: Invoice) -> str:
    relative = f"invoices/{invoice.number}.pdf"
    if os.getenv("VERCEL") == "1":
        # Serverless demo: PDFs are generated on demand via the billing API.
        return relative

    media_dir = Path(settings.MEDIA_ROOT) / "invoices"
    media_dir.mkdir(parents=True, exist_ok=True)
    absolute = Path(settings.MEDIA_ROOT) / relative
    absolute.write_bytes(render_invoice_pdf_bytes(invoice))
    return relative
