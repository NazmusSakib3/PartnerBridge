from django.db import transaction

from .models import Product, StockAdjustment, StockLevel


@transaction.atomic
def ensure_stock_row(product: Product) -> StockLevel:
    stock, _ = StockLevel.objects.select_for_update().get_or_create(product=product)
    return stock


@transaction.atomic
def apply_stock_adjustment(
    *,
    product: Product,
    delta: int,
    reason: str,
    note: str = "",
    user=None,
) -> StockAdjustment:
    stock = ensure_stock_row(product)
    stock.quantity_on_hand += delta
    stock.save(update_fields=["quantity_on_hand", "updated_at"])
    return StockAdjustment.objects.create(
        product=product,
        delta=delta,
        reason=reason,
        note=note,
        created_by=user,
    )
