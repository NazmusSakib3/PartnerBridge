from rest_framework import serializers

from apps.catalog.models import Product

from .models import Order, OrderLine


class OrderLineSerializer(serializers.ModelSerializer):
    product_sku = serializers.CharField(source="product.sku", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)
    line_total = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)

    class Meta:
        model = OrderLine
        fields = (
            "id",
            "product",
            "product_sku",
            "product_name",
            "quantity",
            "unit_price",
            "line_total",
        )
        read_only_fields = ("id", "unit_price")


class OrderSerializer(serializers.ModelSerializer):
    lines = OrderLineSerializer(many=True)
    total_amount = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)

    class Meta:
        model = Order
        fields = (
            "id",
            "organization",
            "partner_organization",
            "status",
            "reference",
            "notes",
            "lines",
            "total_amount",
            "created_by",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "status", "created_by", "created_at", "updated_at")

    def create(self, validated_data):
        lines_data = validated_data.pop("lines")
        order = Order.objects.create(**validated_data)
        for line in lines_data:
            product: Product = line["product"]
            OrderLine.objects.create(
                order=order,
                product=product,
                quantity=line["quantity"],
                unit_price=product.unit_price,
            )
        return order

    def update(self, instance, validated_data):
        if instance.status != Order.Status.DRAFT:
            raise serializers.ValidationError("Only draft orders can be updated.")
        lines_data = validated_data.pop("lines", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if lines_data is not None:
            instance.lines.all().delete()
            for line in lines_data:
                product: Product = line["product"]
                OrderLine.objects.create(
                    order=instance,
                    product=product,
                    quantity=line["quantity"],
                    unit_price=product.unit_price,
                )
        return instance
