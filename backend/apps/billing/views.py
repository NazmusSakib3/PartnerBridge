from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from apps.accounts.permissions import IsInternalUser, IsPartnerUser
from apps.orders.models import Order
from apps.orders.services import OrderTransitionError

from .models import Invoice
from .serializers import InvoiceSerializer
from .services import create_invoice_for_order
from .tasks import generate_and_issue_invoice


class InvoiceViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = InvoiceSerializer
    filterset_fields = ("status", "partner_organization")
    search_fields = ("number",)

    def get_permissions(self):
        if self.action == "create_from_order":
            return [IsInternalUser()]
        user = self.request.user
        if user.is_authenticated and user.role == user.Role.PARTNER:
            return [IsPartnerUser()]
        return [IsInternalUser()]

    def get_queryset(self):
        qs = Invoice.objects.select_related("order", "partner_organization")
        user = self.request.user
        if user.role == user.Role.PARTNER:
            return qs.filter(partner_organization=user.organization)
        return qs

    @action(detail=False, methods=["post"], url_path="from-order/(?P<order_id>[^/.]+)")
    def create_from_order(self, request, order_id=None):
        try:
            order = Order.objects.get(pk=order_id)
        except Order.DoesNotExist as exc:
            raise ValidationError("Order not found.") from exc
        try:
            invoice = create_invoice_for_order(order)
        except OrderTransitionError as exc:
            raise ValidationError(str(exc)) from exc
        generate_and_issue_invoice.delay(invoice.id)
        return Response(InvoiceSerializer(invoice).data, status=status.HTTP_202_ACCEPTED)
