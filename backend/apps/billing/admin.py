from django.contrib import admin

from .models import Invoice


@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):
    list_display = ("number", "status", "partner_organization", "amount", "issued_at")
    list_filter = ("status",)
    search_fields = ("number", "order__reference")
