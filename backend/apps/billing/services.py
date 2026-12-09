from django.utils import timezone

from apps.orders.models import Order
from apps.orders.services import OrderTransitionError, mark_invoiced

from .models import Invoice


def create_invoice_for_order(order: Order) -> Invoice:
    if order.status not in {Order.Status.FULFILLED, Order.Status.INVOICED}:
        raise OrderTransitionError("Order must be fulfilled before invoicing.")

    invoice, created = Invoice.objects.get_or_create(
        order=order,
        defaults={
            "partner_organization": order.partner_organization,
            "number": f"INV-{order.reference}",
            "amount": order.total_amount,
            "status": Invoice.Status.DRAFT,
        },
    )
    if not created and invoice.status == Invoice.Status.VOID:
        raise OrderTransitionError("Cannot recreate a void invoice.")
    return invoice


def issue_invoice(invoice: Invoice) -> Invoice:
    invoice.status = Invoice.Status.ISSUED
    invoice.issued_at = timezone.now()
    invoice.save(update_fields=["status", "issued_at", "updated_at"])
    mark_invoiced(invoice.order)
    return invoice
