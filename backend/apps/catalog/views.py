from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.permissions import IsInternalUser

from .models import Product, StockAdjustment
from .serializers import ProductSerializer, StockAdjustmentSerializer
from .services import apply_stock_adjustment, ensure_stock_row


class ProductViewSet(viewsets.ModelViewSet):
    serializer_class = ProductSerializer
    permission_classes = [IsInternalUser]
    search_fields = ("sku", "name")
    filterset_fields = ("organization", "is_active")

    def get_queryset(self):
        return Product.objects.select_related("organization", "stock").all()

    def perform_create(self, serializer):
        product = serializer.save()
        ensure_stock_row(product)

    @action(detail=True, methods=["post"], url_path="adjust-stock")
    def adjust_stock(self, request, pk=None):
        product = self.get_object()
        serializer = StockAdjustmentSerializer(data={**request.data, "product": product.id})
        serializer.is_valid(raise_exception=True)
        adjustment = apply_stock_adjustment(
            product=product,
            delta=serializer.validated_data["delta"],
            reason=serializer.validated_data["reason"],
            note=serializer.validated_data.get("note", ""),
            user=request.user,
        )
        return Response(
            StockAdjustmentSerializer(adjustment).data,
            status=status.HTTP_201_CREATED,
        )


class StockAdjustmentViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = StockAdjustmentSerializer
    permission_classes = [IsInternalUser]
    filterset_fields = ("product", "reason")

    def get_queryset(self):
        return StockAdjustment.objects.select_related("product", "created_by").all()
