from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import ProductViewSet, StockAdjustmentViewSet

router = DefaultRouter()
router.register("products", ProductViewSet, basename="product")
router.register("stock-adjustments", StockAdjustmentViewSet, basename="stock-adjustment")

urlpatterns = [
    path("", include(router.urls)),
]
