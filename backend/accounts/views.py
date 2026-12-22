
from django.contrib.auth import get_user_model
from django.db import transaction , models
from django.shortcuts import get_object_or_404
# from requests import post
from django.db import transaction
import secrets
from urllib.parse import urlencode

from django.conf import settings
from django.urls import reverse
# from streamlit import user
from .models import MetaOAuthState
import requests
from django.utils import timezone
from datetime import timedelta
from django.http import HttpResponseRedirect
# from urllib.parse import urlencode

from rest_framework import generics, status
from rest_framework.generics import ListAPIView
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.exceptions import PermissionDenied
from rest_framework import serializers

from drf_spectacular.utils import extend_schema,OpenApiRequest
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema, OpenApiResponse
from .utils import encrypt_token
from .utils import decrypt_token
from django.db.models import Q


from .models import (
    Agency, Client, Membership, BrandProfile,
    SocialMediaAccount, Post, Campaign,ContentPlan, WorkspaceClient,Notification,PostPublication,AuditLog
)

from .serializers import (
    AgencySerializer,
    ClientSerializer,
    LoginSerializer,
    AdminUserSerializer,
    BrandProfileSerializer,
    SocialMediaAccountSerializer,
    PostSerializer,
    CampaignSerializer,
    ContentPlanSerializer,
    WorkspaceClientSerializer,
    NotificationSerializer,
    MetaPageSelectionSerializer,
    AuditLogSerializer,
    PasswordChangeSerializer,
)

from .services.meta_publishing import (
    publish_facebook,
    publish_instagram,
    MetaPublishingError,
)
from accounts.services.audit import create_audit_log
from rest_framework.pagination import PageNumberPagination


class AuditLogPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = None

User = get_user_model()


def create_post_approval_notification(post):
    if not post.workspace_client_id:
        return

    client_memberships = Membership.objects.filter(
        workspace_client=post.workspace_client,
        role__name__iexact="Client"
    ).select_related("user")

    notifications = [
        Notification(
            recipient=membership.user,
            workspace_client=post.workspace_client,
            post=post,
            notification_type="post_submitted",
            title="New Post for Approval",
            message=(
                f"{post.manager} has submitted a new post "
                "for your approval."
            )
        )
        for membership in client_memberships
    ]

    Notification.objects.bulk_create(notifications)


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

# class IsManagerOrClient(IsAuthenticated):
#     def has_permission(self, request, view):
#         if not super().has_permission(request, view):
#             return False

#         return Membership.objects.filter(
#             user=request.user,
#             role__name__in=["Manager", "Client"],
#             client__is_active=True,
#         ).exists()


class IsManagerOrClient(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False

        return Membership.objects.filter(
            user=request.user,
            role__name__in=["Manager", "Client"],
        ).filter(
            Q(
                role__name="Manager",
                client__is_active=True,
            ) |
            Q(
                role__name="Client",
                workspace_client__is_active=True,
            )
        ).exists()

class IsAgencyManager(IsAuthenticated):

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False

        return Membership.objects.filter(
            user=request.user,
            role__name__iexact="Manager",
            client__isnull=False,
            client__is_active=True,
        ).exists()


# class MyWorkspacesAPIView(ListAPIView):
#     serializer_class = ClientSerializer
#     permission_classes = [IsManagerOrClient]

#     def get_queryset(self):
#         return Client.objects.filter(
#             memberships__user=self.request.user,
#             memberships__role__name__in=["Manager", "Client"],
#             is_active=True,
#         ).distinct().order_by("name")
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

        client = serializer.save(agency=admin_membership.agency)

        create_audit_log(
            request=self.request,
            action="create",
            description=f"Company '{client.name}' was created.",
            target=client,
            agency=admin_membership.agency,
            client=client,
            actor=self.request.user,
            actor_role="Admin",
            metadata={
                "company_name": client.name,
            },
        )


# -----------------------------
# Client Details / Update / Deactivate
# -----------------------------

class ClientDetailAPIView(generics.RetrieveUpdateAPIView):
    serializer_class = ClientSerializer
    permission_classes = [IsAgencyAdmin]

    def get_queryset(self):
        return Client.objects.filter(
            agency__memberships__user=self.request.user,
            agency__memberships__role__name__iexact="Admin",
            agency__memberships__client__isnull=True,
        ).distinct()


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
        serializer = LoginSerializer(
            data=request.data,
            context={"request": request}
            )

        if serializer.is_valid():
            return Response(
                serializer.validated_data["response"],
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


@extend_schema(
    request=PasswordChangeSerializer,
    responses={
        200: OpenApiResponse(
            description="Password changed successfully."
        ),
        400: OpenApiResponse(
            description="Password validation failed."
        ),
    },
    tags=["Authentication"],
)
class PasswordChangeAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = PasswordChangeSerializer(
            data=request.data,
            context={"request": request}
        )

        if serializer.is_valid():
            user = serializer.save()

            create_audit_log(
                request=request,
                action="update",
                description=f"{user.username} changed their password.",
                actor=user,
            )

            return Response(
                {"detail": "Password changed successfully."},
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
        user = serializer.save()

        admin_membership = Membership.objects.filter(
            user=self.request.user,
            role__name__iexact="Admin",
            client__isnull=True,
            workspace_client__isnull=True,
        ).select_related("agency").first()

        memberships = Membership.objects.filter(
            user=user
        ).select_related(
            "role",
            "client",
            "workspace_client__workspace"
        )

        role_name = memberships.first().role.name

        workspace_details = []

        for membership in memberships:
            if membership.client:
                workspace = membership.client
            elif membership.workspace_client:
                workspace = membership.workspace_client.workspace
            else:
                continue

            workspace_details.append({
                "id": workspace.id,
                "name": workspace.name,
            })

        create_audit_log(
            request=self.request,
            action="create",
            description=f"{role_name} account '{user.username}' was created.",
            target=user,
            agency=admin_membership.agency,
            actor=self.request.user,
            actor_role="Admin",
            metadata={
                "role": role_name,
                "assigned_workspaces": workspace_details,
            },
        )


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
        user = self.get_object()

        admin_membership = Membership.objects.get(
            user=self.request.user,
            role__name__iexact="Admin",
            client__isnull=True,
            workspace_client__isnull=True,
        )

        def get_assignment_details():
            memberships = Membership.objects.filter(
                user=user
            ).select_related(
                "role",
                "client",
                "workspace_client__workspace"
            )

            role_name = memberships.first().role.name if memberships.exists() else None

            workspace_details = []

            for membership in memberships:
                if membership.client:
                    workspace = membership.client
                elif membership.workspace_client:
                    workspace = membership.workspace_client.workspace
                else:
                    continue

                workspace_details.append({
                    "id": workspace.id,
                    "name": workspace.name,
                })

            return {
                "role": role_name,
                "assigned_workspaces": workspace_details,
            }

        old_details = get_assignment_details()

        serializer.save()

        new_details = get_assignment_details()

        create_audit_log(
            request=self.request,
            action="update",
            description=f"User account '{user.username}' was updated.",
            target=user,
            agency=admin_membership.agency,
            actor=self.request.user,
            actor_role="Admin",
            metadata={
                "before": old_details,
                "after": new_details,
                },
        )

    def destroy(self, request, *args, **kwargs):
        user = self.get_object()

        if user.pk == request.user.pk:
            return Response(
                {"detail": "You cannot deactivate your own account."},
                status=status.HTTP_400_BAD_REQUEST
            )

        admin_membership = Membership.objects.get(
            user=request.user,
            role__name__iexact="Admin",
            client__isnull=True,
            workspace_client__isnull=True,
        )

        user.is_active = False
        user.save(update_fields=["is_active"])

        create_audit_log(
            request=request,
            action="delete",
            description=f"User account '{user.username}' was deactivated.",
            target=user,
            agency=admin_membership.agency,
            actor=request.user,
            actor_role="Admin",
            metadata={
                "is_active": False,
                "deactivated_user": user.username,
            },
        )

        return Response(
            {"detail": "User deactivated successfully."},
            status=status.HTTP_200_OK
        )

class MyWorkspacesAPIView(ListAPIView):
    serializer_class = ClientSerializer
    permission_classes = [IsManagerOrClient]

    def get_queryset(self):
        user = self.request.user

        manager_workspaces = Client.objects.filter(
            memberships__user=user,
            memberships__role__name="Manager",
            is_active=True,
        )

        client_workspaces = Client.objects.filter(
            workspace_clients__memberships__user=user,
            workspace_clients__memberships__role__name="Client",
            workspace_clients__is_active=True,
            is_active=True,
        )

        return (manager_workspaces | client_workspaces).distinct().order_by("name")
# -----------------------------
# Brand Profile
# -----------------------------


class BrandProfileAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get_client_and_role(self, request, client_id):
        client = Client.objects.filter(
            id=client_id,
            is_active=True,
        ).first()

        if not client:
            return None, None

        membership = Membership.objects.filter(
            user=request.user,
            agency=client.agency,
        ).select_related("role").filter(
            models.Q(role__name__iexact="Admin", client__isnull=True)
            | models.Q(client=client)
        ).first()

        if not membership:
            return None, None

        return client, membership.role.name.strip().lower()

    def get_profile_queryset(self, client, role, request):
        queryset = BrandProfile.objects.filter(client=client)

        if role == "manager":
            return queryset.filter(manager=request.user)

        if role == "admin":
            return queryset.filter(manager__isnull=True)

        return queryset.none()

    @extend_schema(responses=BrandProfileSerializer)
    def get(self, request, client_id):
        client, role = self.get_client_and_role(request, client_id)

        if not client:
            return Response(
                {"detail": "Workspace not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        if role not in ["admin", "manager"]:
            return Response(
                {"detail": "You do not have permission to view this brand profile."},
                status=status.HTTP_403_FORBIDDEN
            )

        profile = self.get_profile_queryset(
            client, role, request
        ).first()

        if not profile:
            return Response(
                {"detail": "Brand profile not created yet."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = BrandProfileSerializer(
            profile,
            context={"request": request}
        )
        return Response(serializer.data)

    @extend_schema(request=BrandProfileSerializer)
    def post(self, request, client_id):
        client, role = self.get_client_and_role(request, client_id)

        if not client:
            return Response(
                {"detail": "Workspace not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        if role not in ["admin", "manager"]:
            return Response(
                {"detail": "You do not have permission to create a brand profile."},
                status=status.HTTP_403_FORBIDDEN
            )

        existing = self.get_profile_queryset(
            client, role, request
        ).exists()

        if existing:
            return Response(
                {"detail": "Your brand profile already exists for this workspace."},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = BrandProfileSerializer(
            data=request.data,
            context={"request": request}
        )
        serializer.is_valid(raise_exception=True)

        profile = serializer.save(
            client=client,
            manager=request.user if role == "manager" else None
        )

        create_audit_log(
        request=request,
        action="create",
        description=f"Brand profile '{profile.business_name}' was created.",
        target=profile,
        agency=client.agency,
        client=client,
        actor=request.user,
        actor_role=role.title(),
        metadata={
            "business_name": profile.business_name,
            "industry": profile.industry,
            "website": profile.website,
            "preferred_platforms": profile.preferred_platforms,
        },
    )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )

    @extend_schema(request=BrandProfileSerializer)
    def patch(self, request, client_id):
        client, role = self.get_client_and_role(request, client_id)

        if not client:
            return Response(
                {"detail": "Workspace not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        if role not in ["admin", "manager"]:
            return Response(
                {"detail": "You do not have permission to update this brand profile."},
                status=status.HTTP_403_FORBIDDEN
            )

        profile = self.get_profile_queryset(
            client, role, request
        ).first()

        if not profile:
            return Response(
                {"detail": "Your brand profile was not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = BrandProfileSerializer(
            profile,
            data=request.data,
            partial=True,
            context={"request": request}
        )
        serializer.is_valid(raise_exception=True)

        profile = serializer.save()

        create_audit_log(
            request=request,
            action="update",
            description=f"Brand profile '{profile.business_name}' was updated.",
            target=profile,
            agency=client.agency,
            client=client,
            actor=request.user,
            actor_role=role.title(),
            metadata={
                "business_name": profile.business_name,
                "industry": profile.industry,
                "website": profile.website,
                "preferred_platforms": profile.preferred_platforms,
            },
        )

        return Response(serializer.data)


class ManagerSocialMediaAccountAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get_manager_client(self, request, client_id):
        client = get_object_or_404(
            Client,
            pk=client_id,
            is_active=True
        )

        membership = Membership.objects.filter(
            user=request.user,
            client=client,
            role__name="Manager"
        ).first()

        if not membership:
            return None

        return client

    def get(self, request, client_id):
        client = self.get_manager_client(request, client_id)

        if not client:
            return Response(
                {"detail": "You do not have access to this workspace."},
                status=status.HTTP_404_NOT_FOUND
            )

        accounts = SocialMediaAccount.objects.filter(
            client=client,
            manager=request.user
        ).order_by("-created_at")

        serializer = SocialMediaAccountSerializer(accounts, many=True)
        return Response(serializer.data)
    
    
    @extend_schema(
        request=SocialMediaAccountSerializer,
        responses={201: SocialMediaAccountSerializer}
    )
    def post(self, request, client_id):
        client = self.get_manager_client(request, client_id)

        if not client:
            return Response(
                {"detail": "You do not have access to this workspace."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = SocialMediaAccountSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        account = serializer.save(
            client=client,
            manager=request.user
        )

        create_audit_log(
            request=request,
            action="connect",
            description=f"Social media account was connected for '{client.name}'.",
            target=account,
            agency=client.agency,
            client=client,
            actor=request.user,
            actor_role="Manager",
        )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )

class MetaOAuthStartAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, client_id):
        client = get_object_or_404(
            Client,
            pk=client_id,
            is_active=True
        )

        membership = Membership.objects.filter(
            user=request.user,
            client=client,
            role__name="Manager"
        ).first()

        if not membership:
            return Response(
                {"detail": "You do not have access to this workspace."},
                status=status.HTTP_403_FORBIDDEN
            )

        state = secrets.token_urlsafe(32)

        MetaOAuthState.objects.create(
            manager=request.user,
            client=client,
            state=state
        )

        params = {
            "client_id": settings.META_APP_ID,
            "redirect_uri": settings.META_REDIRECT_URI,
            "state": state,
            "response_type": "code",
            "scope": (
                "pages_show_list,"
                "pages_read_engagement,"
                "pages_manage_posts,"
                "business_management,"
                "instagram_basic,"
                "instagram_content_publish"
            ),
        }

        authorization_url = (
            "https://www.facebook.com/v27.0/dialog/oauth?"
            + urlencode(params)
        )

        return Response({
            "authorization_url": authorization_url
        })



class MetaOAuthCallbackAPIView(APIView):
    permission_classes = [AllowAny]

    def frontend_redirect(self, **params):
        frontend_url = settings.FRONTEND_URL.rstrip("/")
        query_string = urlencode(params)

        return HttpResponseRedirect(
            f"{frontend_url}/manager/social-accounts?{query_string}"
        )

    def get(self, request):
        code = request.query_params.get("code")
        state_value = request.query_params.get("state")
        error = request.query_params.get("error")

        oauth_state = MetaOAuthState.objects.filter(
            state=state_value
        ).first() if state_value else None

        if error:
            params = {
                "meta": "error",
                "message": "Facebook authorization was cancelled or denied."
            }

            if oauth_state:
                params["client_id"] = oauth_state.client_id

            return self.frontend_redirect(**params)

        if not code or not state_value:
            return self.frontend_redirect(
                meta="error",
                message="Missing authorization code or state."
            )

        if not oauth_state:
            return self.frontend_redirect(
                meta="error",
                message="Invalid or expired OAuth state."
            )

        if timezone.now() - oauth_state.created_at > timedelta(minutes=10):
            client_id = oauth_state.client_id
            oauth_state.delete()

            return self.frontend_redirect(
                meta="error",
                client_id=client_id,
                message="OAuth session expired. Please try again."
            )

        graph_url = "https://graph.facebook.com/v27.0"

        try:
            # Exchange authorization code for short-lived user token.
            token_response = requests.get(
                f"{graph_url}/oauth/access_token",
                params={
                    "client_id": settings.META_APP_ID,
                    "client_secret": settings.META_APP_SECRET,
                    "redirect_uri": settings.META_REDIRECT_URI,
                    "code": code,
                },
                timeout=20
            )
            token_data = token_response.json()

            if token_response.status_code != 200 or "access_token" not in token_data:
                return self.frontend_redirect(
                    meta="error",
                    client_id=oauth_state.client_id,
                    message="Failed to exchange authorization code."
                )

            short_lived_token = token_data["access_token"]

            # Exchange for long-lived user token.
            long_token_response = requests.get(
                f"{graph_url}/oauth/access_token",
                params={
                    "grant_type": "fb_exchange_token",
                    "client_id": settings.META_APP_ID,
                    "client_secret": settings.META_APP_SECRET,
                    "fb_exchange_token": short_lived_token,
                },
                timeout=20
            )
            long_token_data = long_token_response.json()

            if (
                long_token_response.status_code != 200
                or "access_token" not in long_token_data
            ):
                return self.frontend_redirect(
                    meta="error",
                    client_id=oauth_state.client_id,
                    message="Failed to obtain long-lived access token."
                )

            user_token = long_token_data["access_token"]

            # Fetch Pages and their linked Instagram accounts.
            pages_response = requests.get(
                f"{graph_url}/me/accounts",
                params={
                    "fields": "id,name,access_token,instagram_business_account",
                    "access_token": user_token,
                },
                timeout=20
            )
            pages_data = pages_response.json()

            if pages_response.status_code != 200:
                return self.frontend_redirect(
                    meta="error",
                    client_id=oauth_state.client_id,
                    message="Could not retrieve Facebook Pages."
                )

            pages = pages_data.get("data", [])

            # Store tokens temporarily on the server.
            oauth_state.user_access_token = encrypt_token(user_token)

            oauth_state.available_pages = [
                {
                    "id": page.get("id"),
                    "name": page.get("name"),
                    "access_token": encrypt_token(page.get("access_token", "")),
                    "instagram_business_account": page.get(
                        "instagram_business_account"
                    )
                }
                for page in pages
            ]

            oauth_state.save(
                update_fields=[
                    "user_access_token",
                    "available_pages"
                ]
            )

            return self.frontend_redirect(
                meta="select-page",
                client_id=oauth_state.client_id
            )

        except requests.RequestException:
            return self.frontend_redirect(
                meta="error",
                client_id=oauth_state.client_id,
                message="Could not communicate with Meta."
            )



class MetaPageSelectionAPIView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: dict})
    def get(self, request, client_id):
        client = get_object_or_404(
            Client,
            pk=client_id,
            is_active=True
        )

        membership = Membership.objects.filter(
            user=request.user,
            client=client,
            role__name="Manager"
        ).first()

        if not membership:
            return Response(
                {"detail": "You do not have access to this workspace."},
                status=status.HTTP_403_FORBIDDEN
            )

        oauth_state = MetaOAuthState.objects.filter(
            manager=request.user,
            client=client
        ).order_by("-created_at").first()

        if not oauth_state:
            return Response(
                {"detail": "No Meta authorization session found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if timezone.now() - oauth_state.created_at > timedelta(minutes=10):
            oauth_state.delete()
            return Response(
                {"detail": "OAuth session expired. Please connect again."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not oauth_state.available_pages:
            return Response(
                {"detail": "No Facebook Pages available for selection."},
                status=status.HTTP_404_NOT_FOUND
            )

        pages = [
            {
                "id": page.get("id"),
                "name": page.get("name"),
                "instagram_account": (
                    {"id": page["instagram_business_account"].get("id")}
                    if page.get("instagram_business_account")
                    else None
                )
            }
            for page in oauth_state.available_pages
        ]

        return Response(
            {"pages": pages},
            status=status.HTTP_200_OK
        )

    @extend_schema(
        request=MetaPageSelectionSerializer,
        responses={200: dict}
    )
    def post(self, request, client_id):
        client = get_object_or_404(
            Client,
            pk=client_id,
            is_active=True
        )

        membership = Membership.objects.filter(
            user=request.user,
            client=client,
            role__name="Manager"
        ).first()

        if not membership:
            return Response(
                {"detail": "You do not have access to this workspace."},
                status=status.HTTP_403_FORBIDDEN
            )

        page_id = request.data.get("page_id")

        if not page_id:
            return Response(
                {"detail": "Facebook Page ID is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        oauth_state = MetaOAuthState.objects.filter(
            manager=request.user,
            client=client
        ).order_by("-created_at").first()

        if not oauth_state:
            return Response(
                {"detail": "No Meta authorization session found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if timezone.now() - oauth_state.created_at > timedelta(minutes=10):
            oauth_state.delete()
            return Response(
                {"detail": "OAuth session expired. Please connect again."},
                status=status.HTTP_400_BAD_REQUEST
            )

        selected_page = next(
            (
                page for page in oauth_state.available_pages
                if page.get("id") == str(page_id)
            ),
            None
        )

        if not selected_page:
            return Response(
                {"detail": "Selected Facebook Page was not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            page_token = decrypt_token(
                selected_page.get("access_token", "")
            )

            user_token = decrypt_token(
                oauth_state.user_access_token
            )

            if not page_token or not user_token:
                return Response(
                    {"detail": "Meta access token is unavailable. Please reconnect."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            graph_url = "https://graph.facebook.com/v27.0"

            # Retrieve the actual Meta User ID.
            user_response = requests.get(
                f"{graph_url}/me",
                params={
                    "fields": "id",
                    "access_token": user_token
                },
                timeout=20
            )

            user_data = user_response.json()

            if (
                user_response.status_code != 200
                or not user_data.get("id")
            ):
                return Response(
                    {"detail": "Could not retrieve Meta user information."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            meta_user_id = str(user_data["id"])

            # Prepare Facebook account data.
            facebook_data = {
                "account_id": str(selected_page["id"]),
                "account_name": selected_page.get("name", ""),
                "username": selected_page.get("name", ""),
                "profile_url": (
                    f"https://www.facebook.com/{selected_page['id']}"
                ),
                "page_id": str(selected_page["id"]),
                "access_token": encrypt_token(page_token),
                "meta_user_id": meta_user_id,
                "is_active": True
            }

            # Prepare Instagram account data, if linked.
            instagram_data = None
            instagram_account = selected_page.get(
                "instagram_business_account"
            )

            if instagram_account and instagram_account.get("id"):
                instagram_id = str(instagram_account["id"])

                instagram_response = requests.get(
                    f"{graph_url}/{instagram_id}",
                    params={
                        "fields": "id,username",
                        "access_token": page_token
                    },
                    timeout=20
                )

                instagram_response_data = instagram_response.json()

                if (
                    instagram_response.status_code != 200
                    or not instagram_response_data.get("id")
                ):
                    return Response(
                        {
                            "detail": "Could not retrieve Instagram account details."
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                instagram_username = instagram_response_data.get(
                    "username",
                    instagram_id
                )

                instagram_data = {
                    "account_id": instagram_id,
                    "account_name": instagram_username,
                    "username": instagram_username,
                    "profile_url": (
                        f"https://www.instagram.com/{instagram_username}/"
                    ),
                    "page_id": str(selected_page["id"]),
                    "access_token": encrypt_token(page_token),
                    "meta_user_id": meta_user_id,
                    "is_active": True
                }

            # Save accounts together. No partial database updates.
            with transaction.atomic():

                SocialMediaAccount.objects.update_or_create(
                    client=client,
                    manager=request.user,
                    platform="facebook",
                    account_id=facebook_data["account_id"],
                    defaults=facebook_data
                )

                if instagram_data:
                    SocialMediaAccount.objects.update_or_create(
                        client=client,
                        manager=request.user,
                        platform="instagram",
                        account_id=instagram_data["account_id"],
                        defaults=instagram_data
                    )

                # Consume the OAuth session after successful selection.
                oauth_state.delete()

            if instagram_data:
                message = (
                    "Facebook Page and linked Instagram account "
                    "connected successfully."
                )
            else:
                message = (
                    "Facebook Page connected successfully. "
                    "No linked Instagram account was found."
                )

            return Response(
                {"detail": message},
                status=status.HTTP_200_OK
            )

        except requests.RequestException:
            return Response(
                {"detail": "Could not communicate with Meta."},
                status=status.HTTP_502_BAD_GATEWAY
            )

        except (ValueError, TypeError):
            return Response(
                {"detail": "Invalid Meta token or response data. Please reconnect."},
                status=status.HTTP_400_BAD_REQUEST
            )


class ManagerSocialMediaAccountDetailAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get_manager_account(self, request, client_id, account_id):
        client = get_object_or_404(
            Client,
            pk=client_id,
            is_active=True
        )

        membership = Membership.objects.filter(
            user=request.user,
            client=client,
            role__name="Manager"
        ).first()

        if not membership:
            return None

        return get_object_or_404(
            SocialMediaAccount,
            pk=account_id,
            client=client,
            manager=request.user
        )

    def get(self, request, client_id, account_id):
        account = self.get_manager_account(request, client_id, account_id)

        if not account:
            return Response(
                {"detail": "You do not have access to this workspace."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = SocialMediaAccountSerializer(account)
        return Response(serializer.data)

    @extend_schema(
    request=SocialMediaAccountSerializer,
    responses={200: SocialMediaAccountSerializer}
    )
    def patch(self, request, client_id, account_id):
        account = self.get_manager_account(request, client_id, account_id)

        if not account:
            return Response(
                {"detail": "You do not have access to this workspace."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = SocialMediaAccountSerializer(
            account,
            data=request.data,
            partial=True
        )
        
        serializer.is_valid(raise_exception=True)
        account = serializer.save()

        create_audit_log(
        request=request,
        action="update",
        description=(
            f"{account.platform.title()} account "
            f"'{account.account_name}' was updated."
        ),
        target=account,
        agency=account.client.agency,
        client=account.client,
        actor=request.user,
        actor_role="Manager",
        metadata={
            "platform": account.platform,
            "account_name": account.account_name,
        },
    )




        return Response(serializer.data)

    
    def delete(self, request, client_id, account_id):
        account = self.get_manager_account(request, client_id, account_id)

        if not account:
            return Response(
                {"detail": "You do not have access to this workspace."},
                status=status.HTTP_404_NOT_FOUND
            )

        account_name = account.account_name
        platform = account.platform
        client = account.client

        create_audit_log(
            request=request,
            action="disconnect",
            description=(
                f"{platform.title()} account "
                f"'{account_name}' was disconnected."
            ),
            target=account,
            agency=client.agency,
            client=client,
            actor=request.user,
            actor_role="Manager",
            metadata={
                "platform": platform,
                "account_name": account_name,
            },
        )

        account.delete()

        return Response(status=status.HTTP_204_NO_CONTENT)

class AdminSocialMediaAccountListAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        is_admin = Membership.objects.filter(
            user=request.user,
            role__name__iexact="Admin",
            client__isnull=True,
            workspace_client__isnull=True
        ).exists()

        if not is_admin:
            return Response(
                {"detail": "You do not have permission to view this page."},
                status=status.HTTP_403_FORBIDDEN
            )

        accounts = SocialMediaAccount.objects.filter(
            client__agency__in=Membership.objects.filter(
                user=request.user,
                role__name__iexact="Admin"
            ).values("agency"),
            is_active=True
        ).select_related(
            "client",
            "manager"
        ).order_by("-created_at")

        serializer = SocialMediaAccountSerializer(
            accounts,
            many=True
        )

        return Response(serializer.data)



class AdminPostListAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, client_id):
        admin_membership = Membership.objects.filter(
            user=request.user,
            role__name__iexact="Admin",
            client__isnull=True,
            workspace_client__isnull=True
        ).first()

        if not admin_membership:
            return Response(
                {"detail": "You do not have permission to view this page."},
                status=status.HTTP_403_FORBIDDEN
            )

        client = get_object_or_404(
            Client,
            pk=client_id,
            agency=admin_membership.agency,
            is_active=True
        )

        posts = Post.objects.filter(
            client=client
        ).prefetch_related(
            "social_accounts"
        ).order_by("-created_at")

        serializer = PostSerializer(
            posts,
            many=True,
            context={
                "request": request,
                "client": client,
            }
        )

        return Response(serializer.data)

# -----------------------------
# Manager Standalone Posts
# -----------------------------

class ManagerPostListCreateAPIView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get_manager_client(self, request, client_id):
        client = get_object_or_404(
            Client,
            pk=client_id,
            is_active=True
        )

        membership = Membership.objects.filter(
            user=request.user,
            client=client,
            role__name__iexact="Manager"
        ).exists()

        if not membership:
            return None

        return client

    def get(self, request, client_id):
        client = self.get_manager_client(request, client_id)

        if not client:
            return Response(
                {"detail": "You do not have access to this workspace."},
                status=status.HTTP_404_NOT_FOUND
            )

        posts = Post.objects.filter(
            client=client,
            manager=request.user
        ).prefetch_related("social_accounts").order_by("-created_at")

        serializer = PostSerializer(
            posts,
            many=True,
            context={
                "request": request,
                "client": client,
            }
        )

        return Response(serializer.data)

    @extend_schema(
    request=PostSerializer,
    responses={201: PostSerializer}
    )
    def post(self, request, client_id):
        client = self.get_manager_client(request, client_id)

        if not client:
            return Response(
                {"detail": "You do not have access to this workspace."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = PostSerializer(
            data=request.data,
            context={
                "request": request,
                "client": client,
            }
        )

        serializer.is_valid(raise_exception=True)

        
        post = serializer.save(
        client=client,
        manager=request.user
        )

        create_audit_log(
            request=request,
            action="create",
            description=(
                f"Post '{post.id}' was created "
                f"for '{client.name}'."
            ),
            target=post,
            agency=client.agency,
            client=client,
            actor=request.user,
            actor_role="Manager",
            metadata={
                "post_id": post.id,
                "status": post.status,
            },
        )


        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )


class ManagerPostDetailAPIView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get_manager_client(self, request, client_id):
        client = get_object_or_404(
            Client,
            pk=client_id,
            is_active=True
        )

        membership = Membership.objects.filter(
            user=request.user,
            client=client,
            role__name__iexact="Manager"
        ).exists()

        if not membership:
            return None

        return client

    @extend_schema(
        request=PostSerializer,
        responses={200: PostSerializer}
    )
    def patch(self, request, client_id, post_id):
        client = self.get_manager_client(request, client_id)

        if not client:
            return Response(
                {"detail": "You do not have access to this workspace."},
                status=status.HTTP_404_NOT_FOUND
            )

        post = get_object_or_404(
            Post,
            pk=post_id,
            client=client,
            manager=request.user
        )

        serializer = PostSerializer(
            post,
            data=request.data,
            partial=True,
            context={
                "request": request,
                "client": client,
            }
        )

        previous_status = post.status

        serializer.is_valid(raise_exception=True)
        post = serializer.save()

        # Clear previous decline feedback when resubmitting
        if (
            previous_status == "declined"
            and post.status == "pending_approval"
        ):
            post.decline_reason = ""
            post.save(update_fields=["decline_reason", "updated_at"])

        # Notify client when a post is submitted for approval
        if (
            previous_status in ["draft", "declined"]
            and post.status == "pending_approval"
        ):
            create_post_approval_notification(post)

        # Audit log for post update
        create_audit_log(
            request=request,
            action="update",
            description=f"Post '{post.id}' was updated.",
            target=post,
            agency=client.agency,
            client=client,
            actor=request.user,
            actor_role="Manager",
            metadata={
                "previous_status": previous_status,
                "current_status": post.status,
            },
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

    def delete(self, request, client_id, post_id):
        client = self.get_manager_client(request, client_id)

        if not client:
            return Response(
                {"detail": "You do not have access to this workspace."},
                status=status.HTTP_404_NOT_FOUND
            )

        post = get_object_or_404(
            Post,
            pk=post_id,
            client=client,
            manager=request.user
        )

        # Store details before deleting the post
        post_id_value = post.id
        post_status = post.status

        # Audit log for post deletion
        create_audit_log(
            request=request,
            action="delete",
            description=f"Post '{post_id_value}' was deleted.",
            target=post,
            agency=client.agency,
            client=client,
            actor=request.user,
            actor_role="Manager",
            metadata={
                "post_id": post_id_value,
                "status": post_status,
            },
        )

        post.delete()

        return Response(
            {"detail": "Post deleted successfully."},
            status=status.HTTP_204_NO_CONTENT
        )


class PublishPostAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, client_id, post_id):

        # 1. Verify workspace
        client = Client.objects.filter(
            pk=client_id,
            is_active=True
        ).first()

        if not client:
            return Response(
                {"detail": "Workspace not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        membership = Membership.objects.filter(
            user=request.user,
            client=client,
            role__name__iexact="Manager"
        ).exists()

        if not membership:
            return Response(
                {"detail": "You do not have access to this workspace."},
                status=status.HTTP_404_NOT_FOUND
            )

        # 2. Verify post ownership
        post = Post.objects.filter(
            pk=post_id,
            client=client,
            manager=request.user
        ).first()

        if not post:
            return Response(
                {"detail": "Post not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        # 3. Only approved posts can be published
        if post.status != "approved":
            return Response(
                {
                    "detail": "Only approved posts can be published."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # 4. Get selected active social accounts
        accounts = list(
            post.social_accounts.filter(
                client=client,
                manager=request.user,
                is_active=True
            )
        )

        if not accounts:
            return Response(
                {
                    "detail": (
                        "No active social accounts selected for this post."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # 5. Validate selected account platforms
        invalid_accounts = [
            account.account_name
            for account in accounts
            if account.platform not in post.platforms
        ]

        if invalid_accounts:
            return Response(
                {
                    "detail": (
                        "Some selected social accounts do not match "
                        "the post platforms."
                    ),
                    "accounts": invalid_accounts,
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        results = []

        # 6. Publish independently to each selected account
        for account in accounts:

            # Claim this account's publication record
            with transaction.atomic():

                locked_post = Post.objects.select_for_update().get(
                    pk=post.pk
                )

                if locked_post.status != "approved":
                    return Response(
                        {
                            "detail": (
                                "Post approval status changed. "
                                "Publishing stopped."
                            ),
                            "results": results,
                        },
                        status=status.HTTP_409_CONFLICT
                    )

                publication, created = (
                    PostPublication.objects.select_for_update().get_or_create(
                        post=locked_post,
                        social_account=account,
                        defaults={"status": "pending"}
                    )
                )

                if not created:

                    if publication.status == "published":
                        results.append({
                            "account": account.account_name,
                            "platform": account.platform,
                            "status": "skipped",
                            "detail": "Already published."
                        })
                        continue

                    if publication.status == "pending":
                        results.append({
                            "account": account.account_name,
                            "platform": account.platform,
                            "status": "skipped",
                            "detail": "Publication is already pending."
                        })
                        continue

                    # Failed publication: allow retry
                    publication.status = "pending"
                    publication.error_message = ""
                    publication.external_post_id = ""
                    publication.published_at = None
                    publication.save()

            # 7. Call Meta API outside database transaction
            try:
                if account.platform == "facebook":
                    external_id = publish_facebook(
                        post,
                        account
                    )

                elif account.platform == "instagram":
                    external_id = publish_instagram(
                        post,
                        account
                    )

                else:
                    raise MetaPublishingError(
                        "Unsupported social platform."
                    )

                # 8. Save successful publication
                with transaction.atomic():

                    publication.status = "published"
                    publication.external_post_id = external_id
                    publication.published_at = timezone.now()
                    publication.error_message = ""
                    publication.save()

                    create_audit_log(
                        request=request,
                        action="publish",
                        description=(
                            f"Post '{post.id}' was published to "
                            f"{account.platform} account "
                            f"'{account.account_name}'."
                        ),
                        target=post,
                        agency=client.agency,
                        client=client,
                        actor=request.user,
                        actor_role="Manager",
                        metadata={
                            "post_id": post.id,
                            "platform": account.platform,
                            "account_name": account.account_name,
                            "external_post_id": external_id,
                        },
                    )

                results.append({
                    "account": account.account_name,
                    "platform": account.platform,
                    "status": "published",
                    "external_post_id": external_id,
                })

            except Exception as exc:

                # 9. Save failure independently
                with transaction.atomic():

                    publication.status = "failed"
                    publication.error_message = str(exc)[:5000]
                    publication.save()

                results.append({
                    "account": account.account_name,
                    "platform": account.platform,
                    "status": "failed",
                    "detail": str(exc),
                })

        # 10. Update overall post status
        publication_statuses = list(
            post.publications.values_list("status", flat=True)
        )

        if publication_statuses and all(
            item == "published"
            for item in publication_statuses
        ):
            post.status = "published"
            post.save(update_fields=["status"])

        # 11. Calculate publication results
        published_count = sum(
            1 for item in results
            if item["status"] == "published"
        )

        failed_count = sum(
            1 for item in results
            if item["status"] == "failed"
        )

        skipped_count = sum(
            1 for item in results
            if item["status"] == "skipped"
        )

        # 12. Return response
        return Response(
            {
                "detail": "Publishing process completed.",
                "published": published_count,
                "failed": failed_count,
                "skipped": skipped_count,
                "post_status": post.status,
                "results": results,
            },
            status=status.HTTP_200_OK
        )


# -----------------------------
# Campaign List and Create
# -----------------------------


class CampaignListCreateAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get_client_and_role(self, request, client_id):
        client = Client.objects.filter(
            pk=client_id,
            is_active=True
        ).first()

        if not client:
            return None, None

        membership = Membership.objects.filter(
            user=request.user,
            agency=client.agency,
        ).select_related("role").filter(
            models.Q(
                role__name__iexact="Admin",
                client__isnull=True,
                workspace_client__isnull=True
            )
            | models.Q(
                role__name__iexact="Manager",
                client=client
            )
            | models.Q(
                role__name__iexact="Client",
                workspace_client__workspace=client,
                workspace_client__is_active=True
            )
        ).first()

        if not membership:
            return None, None

        return client, membership.role.name.strip().lower()

    def get(self, request, client_id):
        client, role = self.get_client_and_role(
            request,
            client_id
        )

        if not client:
            return Response(
                {"detail": "Workspace not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        campaigns = Campaign.objects.filter(
            client=client
        )

        if role == "manager":
            campaigns = campaigns.filter(
                manager=request.user
            )

        elif role == "client":
            # Client can view all campaigns
            # belonging to their assigned workspace.
            pass

        elif role != "admin":
            return Response(
                {"detail": "You do not have permission to view campaigns."},
                status=status.HTTP_403_FORBIDDEN
            )

        campaigns = campaigns.order_by("-created_at")

        serializer = CampaignSerializer(
            campaigns,
            many=True
        )

        return Response(serializer.data)

    @extend_schema(
        request=CampaignSerializer,
        responses={201: CampaignSerializer}
    )
    def post(self, request, client_id):
        client, role = self.get_client_and_role(
            request,
            client_id
        )

        if not client:
            return Response(
                {"detail": "Workspace not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        if role != "manager":
            return Response(
                {"detail": "Only managers can create campaigns."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = CampaignSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        campaign = serializer.save(
            client=client,
            manager=request.user
        )

        # Audit log for campaign creation
        create_audit_log(
            request=request,
            action="create",
            description=f"Campaign '{campaign.id}' was created.",
            target=campaign,
            agency=client.agency,
            client=client,
            actor=request.user,
            actor_role="Manager",
            metadata={
                "campaign_id": campaign.id,
            },
        )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )

# -----------------------------
# Campaign Details / Update / Delete
# -----------------------------

class CampaignDetailAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get_campaign(self, request, client_id, campaign_id):
        client = Client.objects.filter(
            pk=client_id,
            is_active=True
        ).first()

        if not client:
            return None, None, None

        membership = Membership.objects.filter(
            user=request.user,
            agency=client.agency,
        ).select_related("role").filter(
            models.Q(
                role__name__iexact="Admin",
                client__isnull=True
            )
            | models.Q(client=client)
        ).first()

        if not membership:
            return client, None, None

        role = membership.role.name.strip().lower()

        campaign = Campaign.objects.filter(
            pk=campaign_id,
            client=client
        ).first()

        if not campaign:
            return client, role, None

        if role == "manager" and campaign.manager_id != request.user.id:
            return client, role, None

        if role not in ["admin", "manager", "client"]:
            return client, role, None

        return client, role, campaign

    def get(self, request, client_id, campaign_id):
        client, role, campaign = self.get_campaign(
            request, client_id, campaign_id
        )

        if not client or not campaign:
            return Response(
                {"detail": "Campaign not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        campaign_serializer = CampaignSerializer(campaign)

        posts = Post.objects.filter(
            campaign=campaign
        ).prefetch_related("social_accounts").order_by("-created_at")

        post_serializer = PostSerializer(
            posts,
            many=True,
            context={
                "request": request,
                "client": client,
            }
        )

        response_data = campaign_serializer.data
        response_data["posts"] = post_serializer.data

        return Response(response_data)

    @extend_schema(
        request=CampaignSerializer,
        responses={200: CampaignSerializer}
    )
    def patch(self, request, client_id, campaign_id):
        client, role, campaign = self.get_campaign(
            request, client_id, campaign_id
        )

        if not client or not campaign:
            return Response(
                {"detail": "Campaign not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        if role not in ["admin", "manager"]:
            return Response(
                {"detail": "You do not have permission to update this campaign."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = CampaignSerializer(
            campaign,
            data=request.data,
            partial=True
        )

        serializer.is_valid(raise_exception=True)
        campaign = serializer.save()

        # Audit log for campaign update
        create_audit_log(
            request=request,
            action="update",
            description=f"Campaign '{campaign.id}' was updated.",
            target=campaign,
            agency=client.agency,
            client=client,
            actor=request.user,
            actor_role=role.capitalize(),
            metadata={
                "campaign_id": campaign.id,
            },
        )

        return Response(serializer.data)

    def delete(self, request, client_id, campaign_id):
        client, role, campaign = self.get_campaign(
            request, client_id, campaign_id
        )

        if not client or not campaign:
            return Response(
                {"detail": "Campaign not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        if role not in ["admin", "manager"]:
            return Response(
                {"detail": "You do not have permission to delete this campaign."},
                status=status.HTTP_403_FORBIDDEN
            )

        # Store campaign details before deletion
        campaign_id_value = campaign.id

        # Audit log for campaign deletion
        create_audit_log(
            request=request,
            action="delete",
            description=f"Campaign '{campaign_id_value}' was deleted.",
            target=campaign,
            agency=client.agency,
            client=client,
            actor=request.user,
            actor_role=role.capitalize(),
            metadata={
                "campaign_id": campaign_id_value,
            },
        )

        campaign.delete()

        return Response(
            {"detail": "Campaign deleted successfully."},
            status=status.HTTP_204_NO_CONTENT
        )

# -----------------------------
# Campaign Post Creation
# -----------------------------


class CampaignPostListCreateAPIView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get_client_and_role(self, request, client_id):
        client = Client.objects.filter(
            pk=client_id,
            is_active=True
        ).first()

        if not client:
            return None, None

        membership = Membership.objects.filter(
            user=request.user,
            agency=client.agency,
        ).select_related("role").filter(
            models.Q(
                role__name__iexact="Admin",
                client__isnull=True,
                workspace_client__isnull=True
            )
            | models.Q(
                role__name__iexact="Manager",
                client=client
            )
            | models.Q(
                role__name__iexact="Client",
                workspace_client__workspace=client,
                workspace_client__is_active=True
            )
        ).first()

        if not membership:
            return None, None

        return client, membership.role.name.strip().lower()

    def get(self, request, client_id, campaign_id):
        client, role = self.get_client_and_role(
            request,
            client_id
        )

        if not client:
            return Response(
                {"detail": "Workspace not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        campaign = Campaign.objects.filter(
            pk=campaign_id,
            client=client
        ).first()

        if not campaign:
            return Response(
                {"detail": "Campaign not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if role == "manager" and campaign.manager_id != request.user.id:
            return Response(
                {"detail": "You do not have access to this campaign."},
                status=status.HTTP_404_NOT_FOUND
            )

        if role not in ["admin", "manager", "client"]:
            return Response(
                {"detail": "You do not have permission to view posts."},
                status=status.HTTP_403_FORBIDDEN
            )

        posts = Post.objects.filter(
            client=client,
            campaign=campaign
        ).select_related(
            "manager",
            "campaign"
        ).order_by("-created_at")

        serializer = PostSerializer(
            posts,
            many=True,
            context={
                "request": request,
                "client": client,
            }
        )

        return Response(serializer.data)

    @extend_schema(
        request=PostSerializer,
        responses={201: PostSerializer}
    )
    def post(self, request, client_id, campaign_id):
        client, role = self.get_client_and_role(
            request,
            client_id
        )

        if not client:
            return Response(
                {"detail": "Workspace not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        if role != "manager":
            return Response(
                {"detail": "Only managers can create campaign posts."},
                status=status.HTTP_403_FORBIDDEN
            )

        campaign = get_object_or_404(
            Campaign,
            pk=campaign_id,
            client=client,
            manager=request.user
        )

        serializer = PostSerializer(
            data=request.data,
            context={
                "request": request,
                "client": client,
            }
        )

        serializer.is_valid(raise_exception=True)

        post = serializer.save(
            client=client,
            manager=request.user,
            campaign=campaign
        )

        # Audit log for post creation
        create_audit_log(
            request=request,
            action="create",
            description=(
                f"Post '{post.id}' was created "
                f"under campaign '{campaign.id}'."
            ),
            target=post,
            agency=client.agency,
            client=client,
            actor=request.user,
            actor_role="Manager",
            metadata={
                "post_id": post.id,
                "campaign_id": campaign.id,
                "status": post.status,
            },
        )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )

# -----------------------------
# Campaign Post Details / Update / Delete
# -----------------------------

class CampaignPostDetailAPIView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get_campaign_post(self, request, client_id, campaign_id, post_id):
        client = Client.objects.filter(
            pk=client_id,
            is_active=True
        ).first()

        if not client:
            return None, None

        membership = Membership.objects.filter(
            user=request.user,
            client=client,
            role__name__iexact="Manager"
        ).exists()

        if not membership:
            return None, None

        post = Post.objects.filter(
            pk=post_id,
            client=client,
            manager=request.user,
            campaign_id=campaign_id,
            campaign__manager=request.user
        ).first()

        return client, post

    @extend_schema(
        request=PostSerializer,
        responses={200: PostSerializer}
    )
    def patch(self, request, client_id, campaign_id, post_id):
        client, post = self.get_campaign_post(
            request, client_id, campaign_id, post_id
        )

        if not client or not post:
            return Response(
                {"detail": "Campaign post not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = PostSerializer(
            post,
            data=request.data,
            partial=True,
            context={
                "request": request,
                "client": client,
            }
        )

        previous_status = post.status

        serializer.is_valid(raise_exception=True)
        post = serializer.save()

        # Clear previous decline feedback when resubmitting
        if (
            previous_status == "declined"
            and post.status == "pending_approval"
        ):
            post.decline_reason = ""
            post.save(update_fields=["decline_reason", "updated_at"])

        # Notify client when post is submitted for approval
        if (
            previous_status in ["draft", "declined"]
            and post.status == "pending_approval"
        ):
            create_post_approval_notification(post)

        # Audit log for campaign post update
        create_audit_log(
            request=request,
            action="update",
            description=(
                f"Post '{post.id}' under campaign "
                f"'{campaign_id}' was updated."
            ),
            target=post,
            agency=client.agency,
            client=client,
            actor=request.user,
            actor_role="Manager",
            metadata={
                "post_id": post.id,
                "campaign_id": campaign_id,
                "previous_status": previous_status,
                "current_status": post.status,
            },
        )

        return Response(serializer.data)

    def delete(self, request, client_id, campaign_id, post_id):
        client, post = self.get_campaign_post(
            request, client_id, campaign_id, post_id
        )

        if not client or not post:
            return Response(
                {"detail": "Campaign post not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        # Store details before deletion
        post_id_value = post.id
        post_status = post.status

        # Audit log for campaign post deletion
        create_audit_log(
            request=request,
            action="delete",
            description=(
                f"Post '{post_id_value}' under campaign "
                f"'{campaign_id}' was deleted."
            ),
            target=post,
            agency=client.agency,
            client=client,
            actor=request.user,
            actor_role="Manager",
            metadata={
                "post_id": post_id_value,
                "campaign_id": campaign_id,
                "status": post_status,
            },
        )

        post.delete()

        return Response(
            {"detail": "Campaign post deleted successfully."},
            status=status.HTTP_204_NO_CONTENT
        )

# -----------------------------
# Content Planning List and Create
# -----------------------------


class ContentPlanListCreateAPIView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get_accessible_client(self, request, client_id):
        client = Client.objects.filter(
            pk=client_id,
            is_active=True
        ).first()

        if not client:
            return None

        # Manager access
        is_manager = Membership.objects.filter(
            user=request.user,
            client=client,
            role__name__iexact="Manager"
        ).exists()

        # Client access through WorkspaceClient
        is_client = Membership.objects.filter(
            user=request.user,
            role__name__iexact="Client",
            workspace_client__workspace=client,
            workspace_client__is_active=True
        ).exists()

        if not (is_manager or is_client):
            return None

        return client

    def get(self, request, client_id):
        client = self.get_accessible_client(request, client_id)

        if not client:
            return Response(
                {"detail": "You do not have access to this workspace."},
                status=status.HTTP_404_NOT_FOUND
            )

        plans = ContentPlan.objects.filter(
            client=client
        ).select_related(
            "campaign", "manager"
        ).order_by("-created_at")

        serializer = ContentPlanSerializer(
            plans,
            many=True,
            context={
                "request": request,
                "client": client,
            }
        )

        return Response(serializer.data)

    @extend_schema(
        request=ContentPlanSerializer,
        responses={201: ContentPlanSerializer}
    )
    def post(self, request, client_id):
        client = self.get_accessible_client(request, client_id)

        if not client:
            return Response(
                {"detail": "You do not have access to this workspace."},
                status=status.HTTP_404_NOT_FOUND
            )

        # Only Managers can create content plans
        is_manager = Membership.objects.filter(
            user=request.user,
            client=client,
            role__name__iexact="Manager"
        ).exists()

        if not is_manager:
            return Response(
                {"detail": "Only managers can create content plans."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = ContentPlanSerializer(
            data=request.data,
            context={
                "request": request,
                "client": client,
            }
        )

        serializer.is_valid(raise_exception=True)

        serializer.save(
            client=client,
            manager=request.user
        )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )

# -----------------------------
# Content Planning Details / Update / Delete
# -----------------------------

class ContentPlanDetailAPIView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get_content_plan(self, request, client_id, plan_id):
        client = Client.objects.filter(
            pk=client_id,
            is_active=True
        ).first()

        if not client:
            return None, None

        membership = Membership.objects.filter(
            user=request.user,
            client=client,
            role__name__iexact="Manager"
        ).exists()

        if not membership:
            return None, None

        plan = ContentPlan.objects.filter(
            pk=plan_id,
            client=client,
            manager=request.user
        ).first()

        return client, plan

    def get(self, request, client_id, plan_id):
        client, plan = self.get_content_plan(
            request, client_id, plan_id
        )

        if not client or not plan:
            return Response(
                {"detail": "Content plan not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = ContentPlanSerializer(
            plan,
            context={
                "request": request,
                "client": client,
            }
        )

        return Response(serializer.data)

    @extend_schema(
        request=ContentPlanSerializer,
        responses={200: ContentPlanSerializer}
    )
    def patch(self, request, client_id, plan_id):
        client, plan = self.get_content_plan(
            request, client_id, plan_id
        )

        if not client or not plan:
            return Response(
                {"detail": "Content plan not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = ContentPlanSerializer(
            plan,
            data=request.data,
            partial=True,
            context={
                "request": request,
                "client": client,
            }
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(serializer.data)

    def delete(self, request, client_id, plan_id):
        client, plan = self.get_content_plan(
            request, client_id, plan_id
        )

        if not client or not plan:
            return Response(
                {"detail": "Content plan not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        plan.delete()

        return Response(
            {"detail": "Content plan deleted successfully."},
            status=status.HTTP_204_NO_CONTENT
        )

class WorkspaceClientsAPIView(ListAPIView):
    serializer_class = WorkspaceClientSerializer
    permission_classes = [IsManagerOrClient]

    def get_queryset(self):
        workspace_id = self.kwargs["workspace_id"]

        return WorkspaceClient.objects.filter(
            workspace_id=workspace_id,
            workspace__memberships__user=self.request.user,
            workspace__memberships__role__name="Manager",
            is_active=True,
        ).distinct().order_by("name")


class NotificationListAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        notifications = Notification.objects.filter(
            recipient=request.user
        ).select_related(
            "workspace_client", "post"
        ).order_by("-created_at")

        serializer = NotificationSerializer(
            notifications,
            many=True
        )

        return Response(serializer.data)

class NotificationReadAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        notification = get_object_or_404(
            Notification,
            pk=pk,
            recipient=request.user
        )

        notification.is_read = True
        notification.save(update_fields=["is_read"])

        return Response({
            "message": "Notification marked as read."
        })

class NotificationReadAllAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request):
        Notification.objects.filter(
            recipient=request.user,
            is_read=False
        ).update(is_read=True)

        return Response({
            "message": "All notifications marked as read."
        })

class ClientPostBaseAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get_workspace_clients(self, request):
        memberships = Membership.objects.filter(
            user=request.user,
            role__name__iexact="Client"
        ).select_related("workspace_client")

        workspace_client_ids = memberships.values_list(
            "workspace_client_id",
            flat=True
        )

        return workspace_client_ids


class ClientPostListAPIView(ClientPostBaseAPIView):

    def get(self, request):
        workspace_client_ids = self.get_workspace_clients(request)

        posts = Post.objects.filter(
            workspace_client_id__in=workspace_client_ids,
            status="pending_approval"
        ).select_related(
            "client",
            "manager",
            "workspace_client",
            "campaign"
        ).prefetch_related(
            "social_accounts"
        ).order_by("-created_at")

        serializer = PostSerializer(
            posts,
            many=True,
            context={"request": request}
        )

        return Response(serializer.data)


class ClientApprovedPostListAPIView(ClientPostBaseAPIView):

    def get(self, request):
        workspace_client_ids = self.get_workspace_clients(request)

        posts = Post.objects.filter(
            workspace_client_id__in=workspace_client_ids,
            status="approved"
        ).select_related(
            "client",
            "manager",
            "workspace_client",
            "campaign"
        ).prefetch_related(
            "social_accounts"
        ).order_by("-created_at")

        serializer = PostSerializer(
            posts,
            many=True,
            context={"request": request}
        )

        return Response(serializer.data)


class ClientPostApproveAPIView(ClientPostBaseAPIView):

    @transaction.atomic
    def post(self, request, post_id):
        workspace_client_ids = self.get_workspace_clients(request)

        post = get_object_or_404(
            Post.objects.select_for_update(),
            pk=post_id,
            workspace_client_id__in=workspace_client_ids
        )

        if post.status != "pending_approval":
            return Response(
                {"detail": "This post is no longer pending approval."},
                status=status.HTTP_400_BAD_REQUEST
            )

        post.status = "approved"
        post.decline_reason = ""
        post.save(update_fields=[
            "status",
            "decline_reason",
            "updated_at"
        ])

        Notification.objects.create(
            recipient=post.manager,
            workspace_client=post.workspace_client,
            post=post,
            notification_type="post_approved",
            title="Post Approved",
            message=(
                f"Your post #{post.id} has been approved "
                f"by {request.user.get_full_name()}."
            )
        )

        # Audit Log
        create_audit_log(
            request=request,
            action="approve",
            description=(
                f"Post #{post.id} was approved by "
                f"{request.user.get_full_name()}."
            ),
            target=post,
            agency=post.client.agency,
            client=post.client,
            actor=request.user,
            actor_role="Client",
            metadata={
                "post_id": post.id,
                "previous_status": "pending_approval",
                "new_status": "approved",
                "workspace_client_id": post.workspace_client_id,
            },
        )

        return Response({
            "detail": "Post approved successfully. Manager has been notified.",
            "post_id": post.id,
            "status": post.status
        })


class ClientPostDeclineSerializer(serializers.Serializer):
    reason = serializers.CharField(
        required=True,
        allow_blank=False
    )


class ClientPostDeclineAPIView(ClientPostBaseAPIView):

    @extend_schema(
        request=ClientPostDeclineSerializer,
        responses={
            200: OpenApiResponse(description="Post declined successfully"),
            400: OpenApiResponse(description="Invalid request")
        }
    )
    @transaction.atomic
    def post(self, request, post_id):
        workspace_client_ids = self.get_workspace_clients(request)

        post = get_object_or_404(
            Post.objects.select_for_update(),
            pk=post_id,
            workspace_client_id__in=workspace_client_ids
        )

        if post.status != "pending_approval":
            return Response(
                {"detail": "Only pending posts can be declined."},
                status=status.HTTP_400_BAD_REQUEST
            )

        reason = request.data.get("reason", "").strip()

        if not reason:
            return Response(
                {"reason": "Please provide a decline reason."},
                status=status.HTTP_400_BAD_REQUEST
            )

        post.status = "declined"
        post.decline_reason = reason
        post.save(update_fields=[
            "status",
            "decline_reason",
            "updated_at"
        ])

        Notification.objects.create(
            recipient=post.manager,
            workspace_client=post.workspace_client,
            post=post,
            notification_type="post_declined",
            title="Post Declined",
            message=(
                f"Your post #{post.id} has been declined "
                f"by {request.user.get_full_name()}.\n"
                f"Reason: {reason}"
            )
        )

        # Audit Log
        create_audit_log(
            request=request,
            action="decline",
            description=(
                f"Post #{post.id} was declined by "
                f"{request.user.get_full_name()}."
            ),
            target=post,
            agency=post.client.agency,
            client=post.client,
            actor=request.user,
            actor_role="Client",
            metadata={
                "post_id": post.id,
                "previous_status": "pending_approval",
                "new_status": "declined",
                "decline_reason": reason,
                "workspace_client_id": post.workspace_client_id,
            },
        )

        return Response({
            "detail": "Post declined successfully. Manager has been notified.",
            "post_id": post.id,
            "status": post.status,
            "decline_reason": post.decline_reason
        })


class AuditLogAPIView(generics.ListAPIView):
    serializer_class = AuditLogSerializer
    permission_classes = [IsAgencyAdmin]
    pagination_class = AuditLogPagination

    def get_queryset(self):
        admin_memberships = Membership.objects.filter(
            user=self.request.user,
            role__name__iexact="Admin",
            client__isnull=True,
            workspace_client__isnull=True,
        )

        agency_ids = admin_memberships.values_list(
            "agency_id",
            flat=True
        )

        return AuditLog.objects.filter(
            agency_id__in=agency_ids
        ).select_related(
            "actor",
            "client",
            "agency"
        ).order_by("-created_at")


class AdminPostActivityAPIView(generics.ListAPIView):
    serializer_class = AuditLogSerializer
    permission_classes = [IsAgencyAdmin]
    pagination_class = AuditLogPagination

    def get_queryset(self):
        admin_memberships = Membership.objects.filter(
            user=self.request.user,
            role__name__iexact="Admin",
            client__isnull=True,
            workspace_client__isnull=True,
        )

        agency_ids = admin_memberships.values_list(
            "agency_id",
            flat=True
        )

        return AuditLog.objects.filter(
            agency_id__in=agency_ids,
            target_type="Post",
            action__in=[
                "create",
                "update",
                "delete",
                "approve",
                "decline",
                "publish",
            ]
        ).select_related(
            "actor",
            "client",
            "agency"
        ).order_by("-created_at")

class LogoutAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        create_audit_log(
            request=request,
            action="logout",
            description=f"{request.user.username} logged out successfully.",
            actor=request.user,
        )

        return Response(
            {"detail": "Logged out successfully."},
            status=status.HTTP_200_OK
        )


class ManagerAuditLogAPIView(generics.ListAPIView):
    serializer_class = AuditLogSerializer
    permission_classes = [IsAgencyManager]
    pagination_class = AuditLogPagination

    def get_queryset(self):
        return AuditLog.objects.filter(
            actor=self.request.user,
            actor_role__iexact="Manager",
        ).select_related(
            "actor", "client", "agency"
        ).order_by("-created_at")