from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import Organization
from apps.catalog.models import Product, StockAdjustment
from apps.catalog.services import apply_stock_adjustment, ensure_stock_row
from apps.orders.models import Order, OrderLine
from apps.orders.services import confirm_order, fulfill_order

User = get_user_model()


class BillingApiTests(APITestCase):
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
        self.product = Product.objects.create(
            organization=self.internal,
            sku="WIDGET-001",
            name="Blue Widget",
            unit_price="19.99",
        )
        ensure_stock_row(self.product)
        apply_stock_adjustment(
            product=self.product,
            delta=20,
            reason=StockAdjustment.Reason.RECEIPT,
            user=self.staff,
        )
        self.order = Order.objects.create(
            organization=self.internal,
            partner_organization=self.partner_org,
            reference="ORD-INV-1",
            created_by=self.staff,
        )
        OrderLine.objects.create(
            order=self.order,
            product=self.product,
            quantity=2,
            unit_price=self.product.unit_price,
        )
        confirm_order(self.order, user=self.staff)
        fulfill_order(self.order, user=self.staff)

    def test_create_invoice_from_fulfilled_order(self):
        self.client.force_authenticate(user=self.staff)
        response = self.client.post(f"/api/billing/from-order/{self.order.id}/")
        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertEqual(response.data["number"], "INV-ORD-INV-1")
