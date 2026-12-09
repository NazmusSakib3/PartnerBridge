from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from apps.accounts.models import Organization
from apps.catalog.models import Product
from apps.catalog.services import apply_stock_adjustment, ensure_stock_row
from apps.catalog.models import StockAdjustment

User = get_user_model()


class Command(BaseCommand):
    help = "Seed demo organizations, users, and catalog data."

    def handle(self, *args, **options):
        internal, _ = Organization.objects.get_or_create(
            slug="acme-ops",
            defaults={
                "name": "Acme Operations",
                "org_type": Organization.OrgType.INTERNAL,
            },
        )
        partner, _ = Organization.objects.get_or_create(
            slug="northwind-trading",
            defaults={
                "name": "Northwind Trading",
                "org_type": Organization.OrgType.PARTNER,
            },
        )

        demos = [
            ("admin", "admin@partnerbridge.local", User.Role.ADMIN, internal, True),
            ("staff", "staff@partnerbridge.local", User.Role.STAFF, internal, False),
            ("partner", "partner@partnerbridge.local", User.Role.PARTNER, partner, False),
        ]
        for username, email, role, org, is_super in demos:
            user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    "email": email,
                    "role": role,
                    "organization": org,
                    "is_staff": is_super or role != User.Role.PARTNER,
                    "is_superuser": is_super,
                },
            )
            user.email = email
            user.role = role
            user.organization = org
            user.is_staff = is_super or role != User.Role.PARTNER
            user.is_superuser = is_super
            user.set_password("Passw0rd!")
            user.save()
            action = "Created" if created else "Updated"
            self.stdout.write(self.style.SUCCESS(f"{action} user {username}"))

        products = [
            ("WIDGET-001", "Blue Widget", "19.99", 100),
            ("WIDGET-002", "Red Widget", "24.50", 40),
            ("GADGET-100", "Smart Gadget", "89.00", 15),
        ]
        for sku, name, price, qty in products:
            product, created = Product.objects.get_or_create(
                organization=internal,
                sku=sku,
                defaults={"name": name, "unit_price": price, "description": name},
            )
            ensure_stock_row(product)
            if created:
                apply_stock_adjustment(
                    product=product,
                    delta=qty,
                    reason=StockAdjustment.Reason.RECEIPT,
                    note="Seed stock",
                )
                self.stdout.write(self.style.SUCCESS(f"Created product {sku}"))

        self.stdout.write(self.style.SUCCESS("Demo data ready."))
        self.stdout.write("Logins (password Passw0rd!): admin / staff / partner")
