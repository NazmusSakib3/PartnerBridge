from django.contrib.auth import get_user_model
from rest_framework import generics, viewsets
from rest_framework.permissions import IsAuthenticated

from .models import Organization
from .permissions import IsAdmin, IsInternalUser
from .serializers import MeSerializer, OrganizationSerializer, UserSerializer

User = get_user_model()


class MeView(generics.RetrieveAPIView):
    serializer_class = MeSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class OrganizationViewSet(viewsets.ModelViewSet):
    queryset = Organization.objects.all()
    serializer_class = OrganizationSerializer
    permission_classes = [IsInternalUser]
    search_fields = ("name", "slug")
    filterset_fields = ("org_type", "is_active")


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.select_related("organization").all()
    serializer_class = UserSerializer
    permission_classes = [IsAdmin]
    search_fields = ("username", "email", "first_name", "last_name")
    filterset_fields = ("role", "organization", "is_active")
