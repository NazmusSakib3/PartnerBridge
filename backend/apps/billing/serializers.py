from rest_framework import serializers

from .models import Invoice


class InvoiceSerializer(serializers.ModelSerializer):
    order_reference = serializers.CharField(source="order.reference", read_only=True)

    class Meta:
        model = Invoice
        fields = (
            "id",
            "order",
            "order_reference",
            "partner_organization",
            "number",
            "status",
            "amount",
            "pdf_path",
            "issued_at",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields
