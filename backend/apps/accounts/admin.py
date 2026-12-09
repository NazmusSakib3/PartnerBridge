from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin

from .models import Organization, User


@admin.register(Organization)
class OrganizationAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "org_type", "is_active", "created_at")
    list_filter = ("org_type", "is_active")
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(User)
class UserAdmin(DjangoUserAdmin):
    list_display = ("username", "email", "role", "organization", "is_active", "is_staff")
    list_filter = ("role", "is_active", "organization")
    fieldsets = DjangoUserAdmin.fieldsets + (
        ("PartnerBridge", {"fields": ("role", "organization")}),
    )
    add_fieldsets = DjangoUserAdmin.add_fieldsets + (
        ("PartnerBridge", {"fields": ("role", "organization")}),
    )
