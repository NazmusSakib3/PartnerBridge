from celery import shared_task
from django.conf import settings
from django.core.mail import send_mail

from .models import Order


@shared_task
def notify_order_status_change(order_id: int) -> dict:
    order = Order.objects.select_related("partner_organization").get(pk=order_id)
    send_mail(
        subject=f"Order {order.reference} is now {order.status}",
        message=(
            f"Partner: {order.partner_organization.name}\n"
            f"Order: {order.reference}\n"
            f"Status: {order.status}\n"
            f"Total: {order.total_amount}"
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[settings.DEFAULT_FROM_EMAIL],
        fail_silently=True,
    )
    return {"order_id": order_id, "status": order.status}
