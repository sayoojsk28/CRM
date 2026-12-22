
from accounts.services.audit import create_audit_log

from rest_framework import serializers
from django.contrib.auth import authenticate, get_user_model
from rest_framework_simplejwt.tokens import RefreshToken
from django.db import transaction
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework_simplejwt.token_blacklist.models import (
    OutstandingToken,
    BlacklistedToken,
)

from .models import (
    Agency,
    AuditLog,
    Client,
    Membership,
    Role,
    BrandProfile,
    SocialMediaAccount,
    Post,
    Campaign,
    ContentPlan,
    WorkspaceClient,
    PostPublication,
)
from .models import Notification
from accounts.services.audit import create_audit_log


User = get_user_model()


# -----------------------------
# Agency Serializer
# -----------------------------

class AgencySerializer(serializers.ModelSerializer):
    class Meta:
        model = Agency
        fields = "__all__"


# -----------------------------
# Client Serializer
# -----------------------------

class ClientSerializer(serializers.ModelSerializer):
    managers = serializers.SerializerMethodField()

    class Meta:
        model = Client
        fields = [
            "id",
            "agency",
            "name",
            "email",
            "is_active",
            "created_at",
            "managers",
        ]
        read_only_fields = [
            "id",
            "agency",
            "created_at",
            "managers",
        ]

    def get_managers(self, obj):
        memberships = Membership.objects.filter(
            client=obj,
            role__name__iexact="Manager",
            user__is_active=True,
        ).select_related("user")

        return [
            {
                "id": membership.user.id,
                "full_name": membership.user.get_full_name(),
                "username": membership.user.username,
            }
            for membership in memberships
        ]

# class AgencySerializer(serializers.ModelSerializer):
#     class Meta:
#         model = Agency
#         fields = [
#             "id",
#             "name",
#             "email",
#             "created_at",
#         ]
#         read_only_fields = fields


# -----------------------------
# Content Plan Serializer
# -----------------------------

class ContentPlanSerializer(serializers.ModelSerializer):

    platforms = serializers.ListField(
        child=serializers.ChoiceField(
            choices=["instagram", "facebook"]
        ),
        allow_empty=False,
        required=True
    )

    media = serializers.FileField(
        required=False,
        allow_null=True
    )

    class Meta:
        model = ContentPlan
        fields = [
            "id",
            "client",
            "manager",
            "campaign",
            "title",
            "brief",
            "content",
            "hashtags",
            "media",
            "platforms",
            "planned_date",
            "status",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "client",
            "manager",
            "created_at",
            "updated_at",
        ]

    def validate_media(self, value):
        if not value:
            return value

        import os

        allowed_extensions = [
            ".jpg",
            ".jpeg",
            ".png",
            ".webp",
            ".mp4",
            ".mov",
        ]

        extension = os.path.splitext(value.name)[1].lower()

        if extension not in allowed_extensions:
            raise serializers.ValidationError(
                "Only JPG, JPEG, PNG, WEBP, MP4 and MOV files are allowed."
            )

        return value

    def validate_platforms(self, value):
        if not value:
            raise serializers.ValidationError(
                "Select at least one platform."
            )

        if len(value) != len(set(value)):
            raise serializers.ValidationError(
                "Duplicate platforms are not allowed."
            )

        return value

    def validate(self, attrs):
        request = self.context.get("request")
        client = self.context.get("client")

        if not request or not client:
            raise serializers.ValidationError(
                "Request and client workspace context are required."
            )

        campaign = attrs.get(
            "campaign",
            self.instance.campaign if self.instance else None
        )

        if campaign:
            if (
                campaign.client_id != client.id
                or campaign.manager_id != request.user.id
            ):
                raise serializers.ValidationError({
                    "campaign": "Select your own campaign within this workspace."
                })

        return attrs

# -----------------------------
# Login Serializer
# -----------------------------

class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        username = attrs.get("username")
        password = attrs.get("password")

        user = User.objects.filter(username=username).first()

        if user and user.check_password(password):
            if not user.is_active:
                raise serializers.ValidationError({
                    "detail": "Your account has been deactivated. Please contact your administrator."
                })

            user = authenticate(
                username=username,
                password=password
            )

        if not user:
            raise serializers.ValidationError(
                {"detail": "Invalid username or password."}
            )

        memberships = list(
            Membership.objects
            .select_related("role", "agency", "client")
            .filter(user=user)
            .order_by("id")
        )

        if not memberships:
            raise serializers.ValidationError(
                {"detail": "No role or agency membership assigned to this account."}
            )

        roles = {m.role.name.strip().lower() for m in memberships}
        agencies = {m.agency_id for m in memberships}

        if len(roles) != 1 or len(agencies) != 1:
            raise serializers.ValidationError(
                {"detail": "Invalid membership configuration. Contact the administrator."}
            )

        membership = memberships[0]

        clients = [
            {
                "id": m.client.id,
                "name": m.client.name,
            }
            for m in memberships
            if m.client
        ]

        refresh = RefreshToken.for_user(user)

        attrs["response"] = {
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": {
                "id": user.id,
                "username": user.username,
                "role": membership.role.name,
                "agency_id": membership.agency.id,
                "agency_name": membership.agency.name,
                "client_id": clients[0]["id"] if clients else None,
                "clients": clients,
            }
        }
        request = self.context.get("request")

        create_audit_log(
            request=request,
            action="login",
            description=f"{user.username} logged in successfully.",
            actor=user,
            agency=membership.agency,
            client=membership.client,
            actor_role=membership.role.name,
            )

        return attrs


class PasswordChangeSerializer(serializers.Serializer):
    old_password = serializers.CharField(
        write_only=True,
        required=True
    )

    new_password = serializers.CharField(
        write_only=True,
        required=True
    )

    confirm_password = serializers.CharField(
        write_only=True,
        required=True
    )

    def validate(self, attrs):
        user = self.context["request"].user

        old_password = attrs.get("old_password")
        new_password = attrs.get("new_password")
        confirm_password = attrs.get("confirm_password")

        # Verify current password
        if not user.check_password(old_password):
            raise serializers.ValidationError({
                "old_password": "Current password is incorrect."
            })

        # Check new password confirmation
        if new_password != confirm_password:
            raise serializers.ValidationError({
                "confirm_password": "New passwords do not match."
            })

        # Prevent reusing current password
        if user.check_password(new_password):
            raise serializers.ValidationError({
                "new_password": "New password must be different from the current password."
            })

        # Django password validators
        try:
            validate_password(new_password, user=user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({
                "new_password": list(exc.messages)
            })

        return attrs

    def save(self, **kwargs):
        user = self.context["request"].user

    # Update password
        user.set_password(self.validated_data["new_password"])
        user.save(update_fields=["password"])

    # Revoke all existing refresh tokens of this user
        outstanding_tokens = OutstandingToken.objects.filter(user=user)

        for token in outstanding_tokens:
            BlacklistedToken.objects.get_or_create(token=token)

        return user
# -----------------------------
# Admin User Management Serializer
# -----------------------------

class AdminUserSerializer(serializers.Serializer):

    id = serializers.IntegerField(read_only=True)

    full_name = serializers.CharField(max_length=255, required=True)
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()

    password = serializers.CharField(
        write_only=True,
        required=False,
        min_length=8
    )

    role = serializers.ChoiceField(choices=["Manager", "Client"])

    client_ids = serializers.ListField(
        child=serializers.IntegerField(),
        allow_empty=False
    )

    is_active = serializers.BooleanField(default=True)

    def validate_username(self, value):
        queryset = User.objects.filter(username=value)

        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)

        if queryset.exists():
            raise serializers.ValidationError(
                "This username is already taken."
            )

        return value

    def validate_email(self, value):
        queryset = User.objects.filter(email__iexact=value)

        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)

        if queryset.exists():
            raise serializers.ValidationError(
                "This email is already registered."
            )

        return value

    def validate(self, attrs):
        if not self.instance and not attrs.get("password"):
            raise serializers.ValidationError({
                "password": "Password is required when creating a user."
            })

        current_memberships = (
            self.instance.memberships.select_related(
                "role", "client", "workspace_client__workspace"
            )
            if self.instance else Membership.objects.none()
        )

        current_membership = current_memberships.first()

        role_name = attrs.get(
            "role",
            current_membership.role.name if current_membership else None
        )

        if "client_ids" in attrs:
            client_ids = attrs["client_ids"]
        elif self.instance:
            client_ids = []

            for membership in current_memberships:
                if membership.client_id:
                    client_ids.append(membership.client_id)
                elif membership.workspace_client_id:
                    client_ids.append(
                        membership.workspace_client.workspace_id
                    )

            client_ids = list(dict.fromkeys(client_ids))
        else:
            client_ids = []

        if role_name == "Client" and len(client_ids) != 1:
            raise serializers.ValidationError({
                "client_ids": "A Client account must have exactly one workspace."
            })

        if role_name == "Manager" and not client_ids:
            raise serializers.ValidationError({
                "client_ids": "A Manager must be assigned to at least one workspace."
            })

        if len(client_ids) != len(set(client_ids)):
            raise serializers.ValidationError({
                "client_ids": "Duplicate workspace selections are not allowed."
            })

        request = self.context.get("request")

        admin_membership = Membership.objects.filter(
            user=request.user,
            role__name__iexact="Admin",
            client__isnull=True,
            workspace_client__isnull=True
        ).select_related("agency").first()

        if not admin_membership:
            raise serializers.ValidationError(
                "Admin agency membership not found."
            )

        agency = admin_membership.agency

        clients = Client.objects.filter(
            id__in=client_ids,
            agency=agency,
            is_active=True
        )

        if clients.count() != len(client_ids):
            raise serializers.ValidationError({
                "client_ids": "One or more selected workspaces are invalid."
            })

        attrs["_agency"] = agency
        attrs["_clients"] = list(clients)

        return attrs

    def _save_memberships(self, user, role_name, agency, clients):
        role = Role.objects.filter(
            name__iexact=role_name
        ).first()

        if not role:
            raise serializers.ValidationError({
                "role": f"{role_name} role does not exist. Create it first."
            })

        # Preserve an existing WorkspaceClient when updating a Client user.
        existing_client_membership = (
            Membership.objects.filter(
                user=user,
                role__name__iexact="Client",
                workspace_client__isnull=False
            )
            .select_related("workspace_client")
            .first()
        )

        workspace_client = (
            existing_client_membership.workspace_client
            if existing_client_membership else None
        )

        Membership.objects.filter(user=user).delete()

        if role_name == "Manager":
            for workspace in clients:
                Membership.objects.create(
                    user=user,
                    agency=agency,
                    client=workspace,
                    role=role
                )

        elif role_name == "Client":
            workspace = clients[0]

            if workspace_client:
                workspace_client.workspace = workspace
                workspace_client.name = user.get_full_name() or user.username
                workspace_client.email = user.email
                workspace_client.is_active = user.is_active
                workspace_client.save()
            else:
                workspace_client = WorkspaceClient.objects.create(
                    workspace=workspace,
                    name=user.get_full_name() or user.username,
                    email=user.email,
                    is_active=user.is_active
                )

            Membership.objects.create(
                user=user,
                agency=agency,
                workspace_client=workspace_client,
                role=role
            )

    @transaction.atomic
    def create(self, validated_data):
        full_name = validated_data.pop("full_name")
        password = validated_data.pop("password")

        role_name = validated_data.pop("role")
        clients = validated_data.pop("_clients")
        agency = validated_data.pop("_agency")

        validated_data.pop("client_ids", None)

        name_parts = full_name.strip().split(maxsplit=1)

        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=password,
            first_name=name_parts[0],
            last_name=name_parts[1] if len(name_parts) > 1 else "",
            is_active=validated_data.get("is_active", True)
        )

        self._save_memberships(user, role_name, agency, clients)

        return user

    @transaction.atomic
    def update(self, instance, validated_data):
        full_name = validated_data.pop("full_name", None)
        password = validated_data.pop("password", None)

        current_membership = instance.memberships.first()

        role_name = validated_data.pop(
            "role",
            current_membership.role.name if current_membership else None
        )

        clients = validated_data.pop(
            "_clients",
            None
        )

        agency = validated_data.pop(
            "_agency",
            current_membership.agency if current_membership else None
        )

        validated_data.pop("client_ids", None)

        if full_name is not None:
            name_parts = full_name.strip().split(maxsplit=1)
            instance.first_name = name_parts[0]
            instance.last_name = (
                name_parts[1] if len(name_parts) > 1 else ""
            )

        instance.username = validated_data.get(
            "username", instance.username
        )
        instance.email = validated_data.get(
            "email", instance.email
        )
        instance.is_active = validated_data.get(
            "is_active", instance.is_active
        )

        if password:
            instance.set_password(password)

        instance.save()

        # If workspace IDs were not supplied, preserve existing assignments.
        if clients is None:
            clients = []

            for membership in instance.memberships.select_related(
                "client", "workspace_client__workspace"
            ):
                if membership.client_id:
                    clients.append(membership.client)
                elif membership.workspace_client_id:
                    clients.append(
                        membership.workspace_client.workspace
                    )

            clients = list({client.id: client for client in clients}.values())

        if role_name and agency and clients:
            self._save_memberships(
                instance,
                role_name,
                agency,
                clients
            )

        return instance

    def to_representation(self, instance):
        memberships = list(
            instance.memberships.select_related(
                "role", "client", "workspace_client__workspace"
            ).all()
        )

        clients = []

        for membership in memberships:
            if membership.client_id:
                clients.append({
                    "id": membership.client.id,
                    "name": membership.client.name
                })

            elif membership.workspace_client_id:
                clients.append({
                    "id": membership.workspace_client.workspace.id,
                    "name": membership.workspace_client.workspace.name
                })

        role = (
            memberships[0].role.name
            if memberships else None
        )

        return {
            "id": instance.id,
            "full_name": instance.get_full_name(),
            "username": instance.username,
            "email": instance.email,
            "role": role,
            "clients": clients,
            "is_active": instance.is_active,
        }
# -----------------------------
# Brand Profile Serializer
# -----------------------------


class BrandProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = BrandProfile
        fields = [
            "id",
            "client",
            "manager",
            "business_name",
            "industry",
            "website",
            "description",
            "logo",
            "brand_primary_color",
            "brand_secondary_color",
            "target_audience",
            "target_age_group",
            "target_location",
            "business_goals",
            "preferred_platforms",
            "contact_person",
            "contact_email",
            "contact_phone",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "client",
            "manager",
            "created_at",
            "updated_at",
        ]

class SocialMediaAccountSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(
    source="client.name",
    read_only=True
    )

    manager_name = serializers.CharField(
    source="manager.get_full_name",
    read_only=True
    )
    class Meta:
        model = SocialMediaAccount
        fields = [
            "id",
            "client",
            "manager",
            "platform",
            "account_name",
            "username",
            "profile_url",
            "account_id",
            "is_active",
            "created_at",
            "updated_at",
            "client_name",
            "manager_name",
        ]
        

        manager_name = serializers.CharField(
            source="manager.get_full_name",
            read_only=True
        )




class PostSerializer(serializers.ModelSerializer):

    social_accounts = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=SocialMediaAccount.objects.all(),
        required=False,
        pk_field=serializers.IntegerField()
    )

    campaign = serializers.PrimaryKeyRelatedField(
        queryset=Campaign.objects.all(),
        required=False,
        allow_null=True
    )

    workspace_client = serializers.PrimaryKeyRelatedField(
        queryset=WorkspaceClient.objects.all(),
        required=True
    )

    platforms = serializers.ListField(
        child=serializers.ChoiceField(
            choices=["instagram", "facebook"]
        ),
        allow_empty=False,
        required=True
    )

    media = serializers.FileField(
        required=False,
        allow_null=True
    )

    campaign_name = serializers.CharField(
        source="campaign.name",
        read_only=True,
        allow_null=True
    )

    decline_reason = serializers.CharField(
        read_only=True,
        allow_null=True
    )

    class Meta:
        model = Post
        fields = [
            "id",
            "client",
            "manager",
            "workspace_client",
            "campaign",
            "social_accounts",
            "content",
            "hashtags",
            "media",
            "platforms",
            "status",
            "created_at",
            "updated_at",
            "campaign_name",
            "decline_reason",
        ]

        read_only_fields = [
            "id",
            "client",
            "manager",
            "created_at",
            "updated_at",
        ]

    def to_internal_value(self, data):
        data = data.copy()

        if hasattr(data, "getlist"):
            account_ids = data.getlist("social_accounts")

            if len(account_ids) == 1 and "," in account_ids[0]:
                data.setlist(
                    "social_accounts",
                    [item.strip() for item in account_ids[0].split(",")]
                )

            # Empty media field should not overwrite existing media on PATCH
            if self.instance and self.partial:
                if not data.get("media"):
                    data.pop("media", None)

        return super().to_internal_value(data)

    def validate_media(self, value):
        if value == "":
            if self.instance:
                return self.instance.media
            return None

        if not value:
            return value

        allowed_extensions = [
            ".jpg",
            ".jpeg",
            ".png",
            ".webp",
            ".mp4",
            ".mov",
        ]

        import os

        extension = os.path.splitext(value.name)[1].lower()

        if extension not in allowed_extensions:
            raise serializers.ValidationError(
                "Only JPG, JPEG, PNG, WEBP, MP4 and MOV files are allowed."
            )

        return value

    def validate_platforms(self, value):
        allowed_platforms = ["instagram", "facebook"]

        if not isinstance(value, list):
            raise serializers.ValidationError(
                "Platforms must be a list."
            )

        if not value:
            raise serializers.ValidationError(
                "Select at least one platform."
            )

        if len(value) != len(set(value)):
            raise serializers.ValidationError(
                "Duplicate platforms are not allowed."
            )

        invalid = [
            platform for platform in value
            if platform not in allowed_platforms
        ]

        if invalid:
            raise serializers.ValidationError(
                "Only Instagram and Facebook are supported."
            )

        return value

    def validate(self, attrs):
        request = self.context.get("request")

        if not request:
            return attrs

        client = self.context.get("client")

        if not client:
            raise serializers.ValidationError(
                "Client workspace context is required."
            )

        workspace_client = attrs.get(
            "workspace_client",
            self.instance.workspace_client if self.instance else None
        )

        if not workspace_client:
            raise serializers.ValidationError({
                "workspace_client": "Please select a workspace client."
            })

        if workspace_client.workspace_id != client.id:
            raise serializers.ValidationError({
                "workspace_client": (
                    "Selected client does not belong to this workspace."
                )
            })

        if not workspace_client.is_active:
            raise serializers.ValidationError({
                "workspace_client": (
                    "Inactive workspace clients cannot be selected."
                )
            })

        campaign = attrs.get(
            "campaign",
            self.instance.campaign if self.instance else None
        )

        if campaign:
            if (
                campaign.client_id != client.id
                or campaign.manager_id != request.user.id
            ):
                raise serializers.ValidationError({
                    "campaign": (
                        "You can only add posts to your own campaigns "
                        "within this workspace."
                    )
                })

        social_accounts = attrs.get("social_accounts", [])

        for account in social_accounts:
            if (
                account.client_id != client.id
                or account.manager_id != request.user.id
            ):
                raise serializers.ValidationError({
                    "social_accounts": (
                        "You can only select your own social accounts "
                        "from this workspace."
                    )
                })

            if not account.is_active:
                raise serializers.ValidationError({
                    "social_accounts":
                    "Inactive social accounts cannot be selected."
                })

        platforms = attrs.get(
            "platforms",
            self.instance.platforms if self.instance else []
        )

        for account in social_accounts:
            if account.platform not in platforms:
                raise serializers.ValidationError({
                    "social_accounts": (
                        "Selected account platform must be included "
                        "in the selected platforms."
                    )
                })

        return attrs

class PostPublicationSerializer(serializers.ModelSerializer):
    platform = serializers.CharField(
        source="social_account.platform",
        read_only=True
    )

    account_name = serializers.CharField(
        source="social_account.account_name",
        read_only=True
    )

    class Meta:
        model = PostPublication
        fields = [
            "id",
            "post",
            "social_account",
            "platform",
            "account_name",
            "status",
            "external_post_id",
            "published_at",
            "error_message",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields

# -----------------------------
# Campaign Serializer
# -----------------------------

class CampaignSerializer(serializers.ModelSerializer):

    class Meta:
        model = Campaign
        fields = [
            "id",
            "client",
            "manager",
            "name",
            "description",
            "objective",
            "start_date",
            "end_date",
            "status",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "client",
            "manager",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        start_date = attrs.get(
            "start_date",
            self.instance.start_date if self.instance else None
        )

        end_date = attrs.get(
            "end_date",
            self.instance.end_date if self.instance else None
        )

        if start_date and end_date and end_date < start_date:
            raise serializers.ValidationError({
                "end_date": "End date cannot be earlier than start date."
            })

        return attrs

class WorkspaceClientSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkspaceClient
        fields = [
            "id",
            "workspace",
            "name",
            "email",
            "is_active",
            "created_at",
        ]

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = [
            "id",
            "workspace_client",
            "post",
            "notification_type",
            "title",
            "message",
            "is_read",
            "created_at",
        ]
        read_only_fields = fields

class MetaPageSelectionSerializer(serializers.Serializer):
    page_id = serializers.CharField()


class AuditLogSerializer(serializers.ModelSerializer):
    actor_name = serializers.SerializerMethodField()
    client_name = serializers.CharField(
        source="client.name",
        read_only=True,
        default=None
    )

    class Meta:
        model = AuditLog
        fields = [
            "id",
            "actor",
            "actor_name",
            "actor_role",
            "client",
            "client_name",
            "action",
            "target_type",
            "target_id",
            "description",
            "metadata",
            "ip_address",
            "created_at",
        ]

    def get_actor_name(self, obj):
        if not obj.actor:
            return "System"

        return obj.actor.get_full_name() or obj.actor.username