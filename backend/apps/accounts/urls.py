from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import MeView, OrganizationViewSet, UserViewSet

router = DefaultRouter()
router.register("organizations", OrganizationViewSet, basename="organization")
router.register("users", UserViewSet, basename="user")

urlpatterns = [
    path("me/", MeView.as_view(), name="me"),
    path("", include(router.urls)),
]
