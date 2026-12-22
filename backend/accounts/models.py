
from django.db import models
from django.conf import settings
from django.core.exceptions import ValidationError

from .storages import PostMediaCloudinaryStorage


class Agency(models.Model):
    name = models.CharField(max_length=255)
    email = models.EmailField(unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class Client(models.Model):
    agency = models.ForeignKey(
        Agency,
        on_delete=models.CASCADE,
        related_name="clients"
    )
    name = models.CharField(max_length=255)
    email = models.EmailField()
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

class Role(models.Model):
    name = models.CharField(max_length=50, unique=True)

    def __str__(self):
        return self.name

class WorkspaceClient(models.Model):
    workspace = models.ForeignKey(
        Client,
        on_delete=models.CASCADE,
        related_name="workspace_clients"
    )
    name = models.CharField(max_length=255)
    email = models.EmailField()
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} - {self.workspace.name}"


class Membership(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="memberships"
    )

    agency = models.ForeignKey(
        Agency,
        on_delete=models.CASCADE,
        related_name="memberships"
    )

    # Manager's workspace assignment
    client = models.ForeignKey(
        Client,
        on_delete=models.CASCADE,
        related_name="memberships",
        null=True,
        blank=True
    )

    # Client's individual account assignment
    workspace_client = models.ForeignKey(
        WorkspaceClient,
        on_delete=models.CASCADE,
        related_name="memberships",
        null=True,
        blank=True
    )

    role = models.ForeignKey(
        Role,
        on_delete=models.PROTECT,
        related_name="memberships"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def clean(self):
        super().clean()

        role_name = self.role.name.strip().lower() if self.role_id else ""

        if role_name not in ["admin", "manager", "client"]:
            raise ValidationError({
                "role": "Invalid role. Allowed roles: Admin, Manager, Client."
            })

        if role_name == "admin":
            if self.client_id or self.workspace_client_id:
                raise ValidationError({
                    "role": "Admin must have agency-level access."
                })

        elif role_name == "manager":
            if not self.client_id:
                raise ValidationError({
                    "client": "Manager must be assigned to a workspace."
                })

            if self.workspace_client_id:
                raise ValidationError({
                    "workspace_client": "Manager cannot have a WorkspaceClient assignment."
                })

        elif role_name == "client":
            if not self.workspace_client_id:
                raise ValidationError({
                    "workspace_client": "Client must be assigned to a workspace client."
                })

            if self.client_id:
                raise ValidationError({
                    "client": "Client must be assigned through WorkspaceClient, not directly to a workspace."
                })

        if self.client_id and self.agency_id:
            if self.client.agency_id != self.agency_id:
                raise ValidationError({
                    "client": "This workspace does not belong to the selected agency."
                })

        if self.workspace_client_id and self.agency_id:
            if self.workspace_client.workspace.agency_id != self.agency_id:
                raise ValidationError({
                    "workspace_client": "This workspace client does not belong to the selected agency."
                })

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.user} - {self.role}"



class BrandProfile(models.Model):
    INDUSTRY_CHOICES = [
        ("retail", "Retail"),
        ("fashion", "Fashion"),
        ("food", "Food & Beverage"),
        ("healthcare", "Healthcare"),
        ("education", "Education"),
        ("technology", "Technology"),
        ("real_estate", "Real Estate"),
        ("other", "Other"),
    ]

    client = models.ForeignKey(
        Client,
        on_delete=models.CASCADE,
        related_name="brand_profiles"
    )

    # Nullable temporarily to preserve existing shared profiles.
    # New Manager profiles will always have an owner.
    manager = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="brand_profiles",
        null=True,
        blank=True
    )

    business_name = models.CharField(max_length=255)
    industry = models.CharField(
        max_length=50,
        choices=INDUSTRY_CHOICES,
        default="other"
    )
    website = models.URLField(blank=True)

    description = models.TextField(blank=True)
    logo = models.ImageField(
        upload_to="brand_logos/",
        blank=True,
        null=True
    )

    brand_primary_color = models.CharField(max_length=7, blank=True)
    brand_secondary_color = models.CharField(max_length=7, blank=True)

    target_audience = models.TextField(blank=True)
    target_age_group = models.CharField(max_length=100, blank=True)
    target_location = models.CharField(max_length=255, blank=True)

    business_goals = models.TextField(blank=True)
    preferred_platforms = models.JSONField(default=list, blank=True)

    contact_person = models.CharField(max_length=255, blank=True)
    contact_email = models.EmailField(blank=True)
    contact_phone = models.CharField(max_length=20, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["client", "manager"],
                name="unique_brand_profile_per_manager_workspace"
            )
        ]

    def __str__(self):
        return f"{self.business_name} - {self.client.name}"


class SocialMediaAccount(models.Model):

    PLATFORM_CHOICES = [
        ("instagram", "Instagram"),
        ("facebook", "Facebook"),
     ]

    client = models.ForeignKey(
        Client,
        on_delete=models.CASCADE,
        related_name="social_media_accounts"
    )

    manager = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="social_media_accounts"
    )

    platform = models.CharField(
        max_length=20,
        choices=PLATFORM_CHOICES
    )

    account_name = models.CharField(max_length=255)
    username = models.CharField(max_length=255)
    profile_url = models.URLField(blank=True)
    account_id = models.CharField(max_length=255, blank=True)
    page_id = models.CharField(max_length=255, blank=True)
    access_token = models.TextField(blank=True)
    token_expires_at = models.DateTimeField(null=True, blank=True)
    meta_user_id = models.CharField(max_length=255, blank=True)

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.account_name} ({self.platform})"

class MetaOAuthState(models.Model):
    manager = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE
    )

    client = models.ForeignKey(
        Client,
        on_delete=models.CASCADE
    )

    state = models.CharField(max_length=255, unique=True)

    created_at = models.DateTimeField(auto_now_add=True)
    user_access_token = models.TextField(blank=True)
    available_pages = models.JSONField(
    default=list,
    blank=True
    )

    def __str__(self):
        return f"Meta OAuth - {self.manager}"


class Campaign(models.Model):

    STATUS_CHOICES = [
        ("draft", "Draft"),
        ("planned", "Planned"),
        ("active", "Active"),
        ("completed", "Completed"),
        ("cancelled", "Cancelled"),
    ]

    client = models.ForeignKey(
        Client,
        on_delete=models.CASCADE,
        related_name="campaigns"
    )

    manager = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="campaigns"
    )

    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    objective = models.TextField(blank=True)

    start_date = models.DateField()
    end_date = models.DateField()

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="draft"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.name} - {self.client.name}"


class ContentPlan(models.Model):

    STATUS_CHOICES = [
        ("idea", "Idea"),
        ("planned", "Planned"),
        ("in_progress", "In Progress"),
        ("ready", "Ready"),
    ]

    PLATFORM_CHOICES = [
        ("instagram", "Instagram"),
        ("facebook", "Facebook"),
    ]

    client = models.ForeignKey(
        Client,
        on_delete=models.CASCADE,
        related_name="content_plans"
    )

    manager = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="content_plans"
    )

    campaign = models.ForeignKey(
        Campaign,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="content_plans"
    )

    title = models.CharField(max_length=255)
    brief = models.TextField(blank=True)
    content = models.TextField(blank=True)
    hashtags = models.TextField(blank=True)

    media = models.FileField(
        upload_to="content_plans/",
        blank=True,
        null=True
    )

    platforms = models.JSONField(default=list, blank=True)

    planned_date = models.DateField(null=True, blank=True)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="idea"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.title} - {self.client.name}"


class Post(models.Model):

    STATUS_CHOICES = [
    ("draft", "Draft"),
    ("pending_approval", "Pending Approval"),
    ("approved", "Approved"),
    ("declined", "Declined"),
    ("published", "Published"),
    ]

    decline_reason = models.TextField(
        blank=True,
        null=True
    )

    PLATFORM_CHOICES = [
        ("instagram", "Instagram"),
        ("facebook", "Facebook"),
    ]

    client = models.ForeignKey(
        Client,
        on_delete=models.CASCADE,
        related_name="posts"
    )

    workspace_client = models.ForeignKey(
        "WorkspaceClient",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="posts"
    )

    manager = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="posts"
    )

    # NULL means this is a standalone post.
    # Campaign relationship can be added later.
    campaign = models.ForeignKey(
        "Campaign",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="posts"
    )

    social_accounts = models.ManyToManyField(
        SocialMediaAccount,
        related_name="posts",
        blank=True
    )

    content = models.TextField()

    hashtags = models.TextField(blank=True)

    media = models.FileField(
    upload_to="post_media/",
    storage=PostMediaCloudinaryStorage(),
    blank=True,
    null=True
)

    platforms = models.JSONField(default=list, blank=True)

    status = models.CharField(
        max_length=30,
        choices=STATUS_CHOICES,
        default="draft"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Post - {self.client.name} - {self.manager}"


class PostPublication(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("published", "Published"),
        ("failed", "Failed"),
    ]

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="publications"
    )

    social_account = models.ForeignKey(
        SocialMediaAccount,
        on_delete=models.CASCADE,
        related_name="publications"
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending"
    )

    external_post_id = models.CharField(
        max_length=255,
        blank=True
    )

    published_at = models.DateTimeField(
        null=True,
        blank=True
    )

    error_message = models.TextField(
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["post", "social_account"],
                name="unique_post_social_publication"
            )
        ]

    def __str__(self):
        return (
            f"Post #{self.post_id} - "
            f"{self.social_account.platform} - "
            f"{self.status}"
        )


class Notification(models.Model):
    NOTIFICATION_TYPES = [
    ("post_submitted", "Post Submitted for Approval"),
    ("post_approved", "Post Approved"),
    ("post_declined", "Post Declined"),
]

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications"
    )

    workspace_client = models.ForeignKey(
        WorkspaceClient,
        on_delete=models.CASCADE,
        related_name="notifications"
    )

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="notifications"
    )

    notification_type = models.CharField(
        max_length=50,
        choices=NOTIFICATION_TYPES
    )

    title = models.CharField(max_length=255)
    message = models.TextField()

    is_read = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} - {self.recipient}"


class AuditLog(models.Model):
    ACTION_CHOICES = [
        ("login", "Login"),
        ("logout", "Logout"),
        ("create", "Create"),
        ("update", "Update"),
        ("delete", "Delete"),
        ("approve", "Approve"),
        ("decline", "Decline"),
        ("publish", "Publish"),
        ("connect", "Connect"),
        ("disconnect", "Disconnect"),
        ("other", "Other"),
    ]

    agency = models.ForeignKey(
        Agency,
        on_delete=models.CASCADE,
        related_name="audit_logs",
    )

    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="audit_logs",
    )

    actor_role = models.CharField(max_length=50)

    # Null for agency-level actions, such as manager creation.
    client = models.ForeignKey(
        Client,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="audit_logs",
    )

    action = models.CharField(
        max_length=20,
        choices=ACTION_CHOICES,
    )

    target_type = models.CharField(max_length=100)
    target_id = models.CharField(max_length=100, blank=True)

    description = models.TextField()

    metadata = models.JSONField(default=dict, blank=True)

    ip_address = models.GenericIPAddressField(
        null=True,
        blank=True,
    )

    user_agent = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["agency", "-created_at"]),
            models.Index(fields=["client", "-created_at"]),
            models.Index(fields=["actor", "-created_at"]),
            models.Index(fields=["action", "-created_at"]),
        ]

    def __str__(self):
        return f"{self.actor} - {self.action} - {self.target_type}"