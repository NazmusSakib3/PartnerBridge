from django.db import transaction
from django.utils import timezone

from apps.catalog.models import StockAdjustment
from apps.catalog.services import apply_stock_adjustment, ensure_stock_row

from .models import Order


class OrderTransitionError(Exception):
    pass


@transaction.atomic
def confirm_order(order: Order, user=None) -> Order:
    if order.status != Order.Status.DRAFT:
        raise OrderTransitionError("Only draft orders can be confirmed.")

    for line in order.lines.select_related("product"):
        stock = ensure_stock_row(line.product)
        available = stock.quantity_on_hand - stock.quantity_reserved
        if line.quantity > available:
            raise OrderTransitionError(
                f"Insufficient stock for {line.product.sku}: need {line.quantity}, have {available}."
            )
        stock.quantity_reserved += line.quantity
        stock.save(update_fields=["quantity_reserved", "updated_at"])

    order.status = Order.Status.CONFIRMED
    order.save(update_fields=["status", "updated_at"])
    return order


@transaction.atomic
def fulfill_order(order: Order, user=None) -> Order:
    if order.status != Order.Status.CONFIRMED:
        raise OrderTransitionError("Only confirmed orders can be fulfilled.")

    for line in order.lines.select_related("product"):
        stock = ensure_stock_row(line.product)
        stock.quantity_reserved -= line.quantity
        stock.save(update_fields=["quantity_reserved", "updated_at"])
        apply_stock_adjustment(
            product=line.product,
            delta=-line.quantity,
            reason=StockAdjustment.Reason.SALE,
            note=f"Fulfill {order.reference}",
            user=user,
        )

    order.status = Order.Status.FULFILLED
    order.save(update_fields=["status", "updated_at"])
    return order


def mark_invoiced(order: Order) -> Order:
    if order.status != Order.Status.FULFILLED:
        raise OrderTransitionError("Only fulfilled orders can be marked invoiced.")
    order.status = Order.Status.INVOICED
    order.updated_at = timezone.now()
    order.save(update_fields=["status", "updated_at"])
    return order
