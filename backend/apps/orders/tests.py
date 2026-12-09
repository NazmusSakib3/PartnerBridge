from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import Organization
from apps.catalog.models import Product, StockAdjustment
from apps.catalog.services import apply_stock_adjustment, ensure_stock_row
from apps.orders.models import Order

User = get_user_model()


class OrderLifecycleTests(APITestCase):
    def setUp(self):
        self.internal = Organization.objects.create(
            name="Acme Ops",
            slug="acme-ops",
            org_type=Organization.OrgType.INTERNAL,
        )
        self.partner_org = Organization.objects.create(
            name="Northwind",
            slug="northwind",
            org_type=Organization.OrgType.PARTNER,
        )
        self.staff = User.objects.create_user(
            username="staff",
            password="Passw0rd!",
            role=User.Role.STAFF,
            organization=self.internal,
            is_staff=True,
        )
        self.partner = User.objects.create_user(
            username="partner",
            password="Passw0rd!",
            role=User.Role.PARTNER,
            organization=self.partner_org,
        )
        self.product = Product.objects.create(
            organization=self.internal,
            sku="WIDGET-001",
            name="Blue Widget",
            unit_price="19.99",
        )
        ensure_stock_row(self.product)
        apply_stock_adjustment(
            product=self.product,
            delta=50,
            reason=StockAdjustment.Reason.RECEIPT,
            note="test stock",
            user=self.staff,
        )

    def test_create_confirm_fulfill_order(self):
        self.client.force_authenticate(user=self.staff)
        create = self.client.post(
            "/api/orders/",
            {
                "organization": self.internal.id,
                "partner_organization": self.partner_org.id,
                "reference": "ORD-TEST-1",
                "notes": "",
                "lines": [{"product": self.product.id, "quantity": 2}],
            },
            format="json",
        )
        self.assertEqual(create.status_code, status.HTTP_201_CREATED)
        order_id = create.data["id"]
        self.assertEqual(create.data["status"], Order.Status.DRAFT)

        confirm = self.client.post(f"/api/orders/{order_id}/confirm/")
        self.assertEqual(confirm.status_code, status.HTTP_200_OK)
        self.assertEqual(confirm.data["status"], Order.Status.CONFIRMED)

        fulfill = self.client.post(f"/api/orders/{order_id}/fulfill/")
        self.assertEqual(fulfill.status_code, status.HTTP_200_OK)
        self.assertEqual(fulfill.data["status"], Order.Status.FULFILLED)

    def test_partner_only_sees_own_orders(self):
        self.client.force_authenticate(user=self.staff)
        self.client.post(
            "/api/orders/",
            {
                "organization": self.internal.id,
                "partner_organization": self.partner_org.id,
                "reference": "ORD-PARTNER-1",
                "notes": "",
                "lines": [{"product": self.product.id, "quantity": 1}],
            },
            format="json",
        )

        other_partner = Organization.objects.create(
            name="Other Co",
            slug="other-co",
            org_type=Organization.OrgType.PARTNER,
        )
        self.client.post(
            "/api/orders/",
            {
                "organization": self.internal.id,
                "partner_organization": other_partner.id,
                "reference": "ORD-OTHER-1",
                "notes": "",
                "lines": [{"product": self.product.id, "quantity": 1}],
            },
            format="json",
        )

        self.client.force_authenticate(user=self.partner)
        response = self.client.get("/api/orders/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        refs = [row["reference"] for row in response.data["results"]]
        self.assertIn("ORD-PARTNER-1", refs)
        self.assertNotIn("ORD-OTHER-1", refs)
