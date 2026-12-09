from django.urls import path

from .views import PartnerDashboardView

urlpatterns = [
    path("dashboard/", PartnerDashboardView.as_view(), name="partner-dashboard"),
]
