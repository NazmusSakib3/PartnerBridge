from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from apps.accounts.permissions import IsInternalUser, IsPartnerUser

from .models import Order
from .serializers import OrderSerializer
from .services import OrderTransitionError, confirm_order, fulfill_order
from .tasks import notify_order_status_change


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    search_fields = ("reference", "notes")
    filterset_fields = ("status", "partner_organization", "organization")

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy", "confirm", "fulfill"}:
            return [IsInternalUser()]
        if self.action in {"list", "retrieve"}:
            user = self.request.user
            if user.is_authenticated and user.role == user.Role.PARTNER:
                return [IsPartnerUser()]
            return [IsInternalUser()]
        return [IsInternalUser()]

    def get_queryset(self):
        qs = Order.objects.select_related(
            "organization",
            "partner_organization",
            "created_by",
        ).prefetch_related("lines__product")
        user = self.request.user
        if user.role == user.Role.PARTNER:
            return qs.filter(partner_organization=user.organization)
        return qs

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=["post"])
    def confirm(self, request, pk=None):
        order = self.get_object()
        try:
            order = confirm_order(order, user=request.user)
        except OrderTransitionError as exc:
            raise ValidationError(str(exc)) from exc
        notify_order_status_change.delay(order.id)
        return Response(OrderSerializer(order).data)

    @action(detail=True, methods=["post"])
    def fulfill(self, request, pk=None):
        order = self.get_object()
        try:
            order = fulfill_order(order, user=request.user)
        except OrderTransitionError as exc:
            raise ValidationError(str(exc)) from exc
        notify_order_status_change.delay(order.id)
        return Response(OrderSerializer(order).data)

    def destroy(self, request, *args, **kwargs):
        order = self.get_object()
        if order.status != Order.Status.DRAFT:
            return Response(
                {"detail": "Only draft orders can be deleted."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().destroy(request, *args, **kwargs)
