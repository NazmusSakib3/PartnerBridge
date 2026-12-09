from django.contrib.auth.models import AbstractUser
from django.db import models


class Organization(models.Model):
    class OrgType(models.TextChoices):
        INTERNAL = "internal", "Internal"
        PARTNER = "partner", "Partner"

    name = models.CharField(max_length=255)
    slug = models.SlugField(unique=True)
    org_type = models.CharField(
        max_length=20,
        choices=OrgType.choices,
        default=OrgType.PARTNER,
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name


class User(AbstractUser):
    class Role(models.TextChoices):
        ADMIN = "admin", "Admin"
        STAFF = "staff", "Staff"
        PARTNER = "partner", "Partner"

    organization = models.ForeignKey(
        Organization,
        on_delete=models.PROTECT,
        related_name="users",
        null=True,
        blank=True,
    )
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.PARTNER)

    class Meta:
        ordering = ["username"]

    @property
    def is_internal(self) -> bool:
        return self.role in {self.Role.ADMIN, self.Role.STAFF}

    def __str__(self) -> str:
        return f"{self.username} ({self.role})"
