from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import Organization
from apps.catalog.models import Product

User = get_user_model()


class CatalogApiTests(APITestCase):
    def setUp(self):
        self.internal = Organization.objects.create(
            name="Acme Ops",
            slug="acme-ops",
            org_type=Organization.OrgType.INTERNAL,
        )
        self.staff = User.objects.create_user(
            username="staff",
            password="Passw0rd!",
            role=User.Role.STAFF,
            organization=self.internal,
            is_staff=True,
        )

    def test_create_product_creates_stock_row(self):
        self.client.force_authenticate(user=self.staff)
        response = self.client.post(
            "/api/catalog/products/",
            {
                "organization": self.internal.id,
                "sku": "SKU-100",
                "name": "Test Item",
                "description": "demo",
                "unit_price": "12.50",
                "is_active": True,
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        product = Product.objects.get(sku="SKU-100")
        self.assertTrue(hasattr(product, "stock"))
        self.assertEqual(product.stock.quantity_on_hand, 0)

    def test_adjust_stock(self):
        self.client.force_authenticate(user=self.staff)
        create = self.client.post(
            "/api/catalog/products/",
            {
                "organization": self.internal.id,
                "sku": "SKU-200",
                "name": "Stock Item",
                "unit_price": "5.00",
                "is_active": True,
            },
            format="json",
        )
        product_id = create.data["id"]
        adjust = self.client.post(
            f"/api/catalog/products/{product_id}/adjust-stock/",
            {"delta": 25, "reason": "receipt", "note": "inbound"},
            format="json",
        )
        self.assertEqual(adjust.status_code, status.HTTP_201_CREATED)
        product = Product.objects.get(pk=product_id)
        self.assertEqual(product.stock.quantity_on_hand, 25)
