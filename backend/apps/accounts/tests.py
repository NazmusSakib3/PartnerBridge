from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Organization

User = get_user_model()


class AccountsApiTests(APITestCase):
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
        self.admin = User.objects.create_user(
            username="admin",
            password="Passw0rd!",
            role=User.Role.ADMIN,
            organization=self.internal,
            is_staff=True,
        )
        self.partner = User.objects.create_user(
            username="partner",
            password="Passw0rd!",
            role=User.Role.PARTNER,
            organization=self.partner_org,
        )

    def test_me_requires_auth(self):
        response = self.client.get(reverse("me"))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_returns_current_user(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.get(reverse("me"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["username"], "admin")
        self.assertEqual(response.data["role"], "admin")

    def test_partner_cannot_list_organizations(self):
        self.client.force_authenticate(user=self.partner)
        response = self.client.get("/api/accounts/organizations/")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_list_organizations(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.get("/api/accounts/organizations/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(response.data["count"], 2)
