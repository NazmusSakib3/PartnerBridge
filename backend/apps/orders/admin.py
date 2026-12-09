from django.contrib import admin

from .models import Order, OrderLine


class OrderLineInline(admin.TabularInline):
    model = OrderLine
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        "reference",
        "status",
        "partner_organization",
        "organization",
        "created_at",
    )
    list_filter = ("status", "partner_organization")
    search_fields = ("reference",)
    inlines = [OrderLineInline]
