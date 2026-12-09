from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsPartnerUser
from apps.billing.models import Invoice
from apps.billing.serializers import InvoiceSerializer
from apps.orders.models import Order
from apps.orders.serializers import OrderSerializer


class PartnerDashboardView(APIView):
    permission_classes = [IsPartnerUser]

    def get(self, request):
        org = request.user.organization
        orders = Order.objects.filter(partner_organization=org).prefetch_related("lines")
        invoices = Invoice.objects.filter(partner_organization=org)
        return Response(
            {
                "organization": {
                    "id": org.id if org else None,
                    "name": org.name if org else None,
                    "slug": org.slug if org else None,
                },
                "stats": {
                    "orders_total": orders.count(),
                    "orders_open": orders.exclude(
                        status__in=[Order.Status.INVOICED, Order.Status.CANCELLED]
                    ).count(),
                    "invoices_open": invoices.exclude(
                        status__in=[Invoice.Status.PAID, Invoice.Status.VOID]
                    ).count(),
                },
                "recent_orders": OrderSerializer(orders[:5], many=True).data,
                "recent_invoices": InvoiceSerializer(invoices[:5], many=True).data,
            }
        )
