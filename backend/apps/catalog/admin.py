from django.contrib import admin

from .models import Product, StockAdjustment, StockLevel


class StockLevelInline(admin.StackedInline):
    model = StockLevel
    extra = 0


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("sku", "name", "organization", "unit_price", "is_active")
    list_filter = ("organization", "is_active")
    search_fields = ("sku", "name")
    inlines = [StockLevelInline]


@admin.register(StockAdjustment)
class StockAdjustmentAdmin(admin.ModelAdmin):
    list_display = ("product", "delta", "reason", "created_by", "created_at")
    list_filter = ("reason",)
