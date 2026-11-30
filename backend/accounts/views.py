
from django.contrib.auth import get_user_model
from django.db import transaction

from rest_framework import generics, status
from rest_framework.generics import ListAPIView
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny

from drf_spectacular.utils import extend_schema

from .models import Agency, Client, Membership
from .serializers import (
    AgencySerializer,
    ClientSerializer,
    LoginSerializer,
    AdminUserSerializer,
)


User = get_user_model()


# -----------------------------
# Admin Permission
# -----------------------------

class IsAgencyAdmin(IsAuthenticated):

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False

        return Membership.objects.filter(
            user=request.user,
            role__name__iexact="Admin",
            client__isnull=True,
        ).exists()

class IsManagerOrClient(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False

        return Membership.objects.filter(
            user=request.user,
            role__name__in=["Manager", "Client"],
        ).exists()


class MyWorkspacesAPIView(ListAPIView):
    serializer_class = ClientSerializer
    permission_classes = [IsManagerOrClient]

    def get_queryset(self):
        return Client.objects.filter(
            memberships__user=self.request.user,
            memberships__role__name__in=["Manager", "Client"],
        ).distinct().order_by("name")
# -----------------------------
# Agency Details
# -----------------------------

class AgencyDetailAPIView(generics.RetrieveAPIView):
    serializer_class = AgencySerializer
    permission_classes = [IsAgencyAdmin]

    def get_queryset(self):
        return Agency.objects.filter(
            memberships__user=self.request.user,
            memberships__role__name__iexact="Admin",
            memberships__client__isnull=True,
        ).distinct()


# -----------------------------
# Client List and Create
# -----------------------------

class ClientListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = ClientSerializer
    permission_classes = [IsAgencyAdmin]

    def get_queryset(self):
        return Client.objects.filter(
            agency__memberships__user=self.request.user,
            agency__memberships__role__name__iexact="Admin",
            agency__memberships__client__isnull=True,
        ).distinct()

    def perform_create(self, serializer):
        admin_membership = Membership.objects.get(
            user=self.request.user,
            role__name__iexact="Admin",
            client__isnull=True,
        )

        serializer.save(agency=admin_membership.agency)


# -----------------------------
# Login
# -----------------------------

@extend_schema(
    request=LoginSerializer,
    responses={200: dict},
)
class LoginAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)

        if serializer.is_valid():
            return Response(
                serializer.validated_data["response"],
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


# -----------------------------
# Admin User List and Create
# -----------------------------

class AdminUserListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = AdminUserSerializer
    permission_classes = [IsAgencyAdmin]

    def get_queryset(self):
        admin_membership = Membership.objects.get(
            user=self.request.user,
            role__name__iexact="Admin",
            client__isnull=True,
        )

        return User.objects.filter(
            memberships__agency=admin_membership.agency,
            memberships__role__name__in=["Manager", "Client"],
        ).distinct().order_by("-date_joined")

    def get_serializer_context(self):
        context = super().get_serializer_context()
        return context

    @transaction.atomic
    def perform_create(self, serializer):
        serializer.save()


# -----------------------------
# Admin User Details / Update / Deactivate
# -----------------------------

class AdminUserDetailAPIView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AdminUserSerializer
    permission_classes = [IsAgencyAdmin]

    def get_queryset(self):
        admin_membership = Membership.objects.get(
            user=self.request.user,
            role__name__iexact="Admin",
            client__isnull=True,
        )

        return User.objects.filter(
            memberships__agency=admin_membership.agency,
            memberships__role__name__in=["Manager", "Client"],
        ).distinct()

    @transaction.atomic
    def perform_update(self, serializer):
        serializer.save()

    def destroy(self, request, *args, **kwargs):
        user = self.get_object()

        if user.pk == request.user.pk:
            return Response(
                {"detail": "You cannot deactivate your own account."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.is_active = False
        user.save(update_fields=["is_active"])

        return Response(
            {"detail": "User deactivated successfully."},
            status=status.HTTP_200_OK
        )

class MyWorkspacesAPIView(ListAPIView):
    serializer_class = ClientSerializer
    permission_classes = [IsManagerOrClient]

    def get_queryset(self):
        return Client.objects.filter(
            memberships__user=self.request.user,
            memberships__role__name__in=["Manager", "Client"],
        ).distinct().order_by("name")