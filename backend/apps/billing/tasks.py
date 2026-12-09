from celery import shared_task
from django.conf import settings
from django.core.mail import send_mail

from .models import Invoice
from .pdf import generate_invoice_pdf
from .services import issue_invoice


@shared_task
def generate_and_issue_invoice(invoice_id: int) -> dict:
    invoice = Invoice.objects.select_related(
        "order",
        "partner_organization",
    ).prefetch_related("order__lines__product").get(pk=invoice_id)

    pdf_path = generate_invoice_pdf(invoice)
    invoice.pdf_path = pdf_path
    invoice.save(update_fields=["pdf_path", "updated_at"])
    issue_invoice(invoice)

    send_mail(
        subject=f"Invoice {invoice.number} issued",
        message=(
            f"Invoice {invoice.number} for order {invoice.order.reference} "
            f"has been issued. Amount: {invoice.amount}. PDF: {pdf_path}"
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[settings.DEFAULT_FROM_EMAIL],
        fail_silently=True,
    )
    return {"invoice_id": invoice_id, "pdf_path": pdf_path}
