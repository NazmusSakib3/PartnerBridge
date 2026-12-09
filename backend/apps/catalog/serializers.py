from rest_framework import serializers

from .models import Product, StockAdjustment, StockLevel


class StockLevelSerializer(serializers.ModelSerializer):
    quantity_available = serializers.IntegerField(read_only=True)

    class Meta:
        model = StockLevel
        fields = (
            "quantity_on_hand",
            "quantity_reserved",
            "quantity_available",
            "reorder_point",
            "updated_at",
        )
        read_only_fields = ("quantity_on_hand", "quantity_reserved", "updated_at")


class ProductSerializer(serializers.ModelSerializer):
    stock = StockLevelSerializer(read_only=True)

    class Meta:
        model = Product
        fields = (
            "id",
            "organization",
            "sku",
            "name",
            "description",
            "unit_price",
            "is_active",
            "stock",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")


class StockAdjustmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = StockAdjustment
        fields = ("id", "product", "delta", "reason", "note", "created_by", "created_at")
        read_only_fields = ("id", "created_by", "created_at")
