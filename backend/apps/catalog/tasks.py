from celery import shared_task
from django.conf import settings
from django.core.mail import send_mail
from django.db.models import F

from .models import StockLevel


@shared_task
def reconcile_stock_levels() -> dict:
    """Flag products at or below reorder point and email a summary."""
    low_stock = StockLevel.objects.select_related(
        "product",
        "product__organization",
    ).filter(quantity_on_hand__lte=F("reorder_point"))

    rows = [
        (
            f"{level.product.organization.slug}/{level.product.sku}: "
            f"{level.quantity_on_hand} (reorder at {level.reorder_point})"
        )
        for level in low_stock
    ]

    body = "Low stock report\n\n" + ("\n".join(rows) if rows else "No low-stock items.")
    send_mail(
        subject="PartnerBridge nightly stock reconciliation",
        message=body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[settings.DEFAULT_FROM_EMAIL],
        fail_silently=True,
    )
    return {"low_stock_count": len(rows)}
