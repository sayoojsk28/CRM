
from django.contrib.auth import get_user_model
from django.db import transaction , models
from django.shortcuts import get_object_or_404
# from requests import post
from django.db import transaction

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


from .models import (
    Agency, Client, Membership, BrandProfile,
    SocialMediaAccount, Post, Campaign,ContentPlan, WorkspaceClient,Notification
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
)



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

class IsManagerOrClient(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False

        return Membership.objects.filter(
            user=request.user,
            role__name__in=["Manager", "Client"],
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

        serializer.save(agency=admin_membership.agency)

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
            is_active=True,
        ).distinct().order_by("name")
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

        serializer.save(
            client=client,
            manager=request.user if role == "manager" else None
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
        serializer.save()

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

        serializer.save(
            client=client,
            manager=request.user
        )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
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
        serializer.save()

        return Response(serializer.data)

    def delete(self, request, client_id, account_id):
        account = self.get_manager_account(request, client_id, account_id)

        if not account:
            return Response(
                {"detail": "You do not have access to this workspace."},
                status=status.HTTP_404_NOT_FOUND
            )

        account.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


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

        serializer.save(
            client=client,
            manager=request.user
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
        serializer.save()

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

        return Response(serializer.data, status=status.HTTP_200_OK)

    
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

        post.delete()

        return Response(
            {"detail": "Post deleted successfully."},
            status=status.HTTP_204_NO_CONTENT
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
                client__isnull=True
            )
            | models.Q(client=client)
        ).first()

        if not membership:
            return None, None

        return client, membership.role.name.strip().lower()

    def get(self, request, client_id):
        client, role = self.get_client_and_role(request, client_id)

        if not client:
            return Response(
                {"detail": "Workspace not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        campaigns = Campaign.objects.filter(client=client)

        if role == "manager":
            campaigns = campaigns.filter(manager=request.user)

        elif role == "client":
            pass

        elif role != "admin":
            return Response(
                {"detail": "You do not have permission to view campaigns."},
                status=status.HTTP_403_FORBIDDEN
            )

        campaigns = campaigns.order_by("-created_at")

        serializer = CampaignSerializer(campaigns, many=True)
        return Response(serializer.data)

    @extend_schema(
        request=CampaignSerializer,
        responses={201: CampaignSerializer}
    )
    def post(self, request, client_id):
        client, role = self.get_client_and_role(request, client_id)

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

        serializer = CampaignSerializer(data=request.data)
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
        serializer.save()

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

    @extend_schema(
        request=PostSerializer,
        responses={201: PostSerializer}
    )
    
    def post(self, request, client_id, campaign_id):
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

        serializer.save(
            client=client,
            manager=request.user,
            campaign=campaign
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
        serializer.save()

        if (
            previous_status == "declined"
            and post.status == "pending_approval"
            ):
            post.decline_reason = ""
            post.save(update_fields=["decline_reason", "updated_at"])

        if (
            previous_status in ["draft", "declined"]
            and post.status == "pending_approval"
        ):
            create_post_approval_notification(post)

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

    def get_manager_client(self, request, client_id):
        client = Client.objects.filter(
            pk=client_id,
            is_active=True
        ).first()

        if not client:
            return None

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

        plans = ContentPlan.objects.filter(
            client=client,
            manager=request.user
        ).select_related("campaign").order_by("-created_at")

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
        client = self.get_manager_client(request, client_id)

        if not client:
            return Response(
                {"detail": "You do not have access to this workspace."},
                status=status.HTTP_404_NOT_FOUND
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

        return Response({
            "detail": "Post declined successfully. Manager has been notified.",
            "post_id": post.id,
            "status": post.status,
            "decline_reason": post.decline_reason
        })
