
from django.db import models
from django.conf import settings
from django.core.exceptions import ValidationError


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

    client = models.ForeignKey(
        Client,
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

        if role_name == "admin" and self.client_id:
            raise ValidationError({
                "client": "Admin must have agency-level access, not a client workspace."
            })

        if role_name in ["manager", "client"] and not self.client_id:
            raise ValidationError({
                "client": f"{self.role.name} must be assigned to a client workspace."
            })

        if self.client_id and self.agency_id:
            if self.client.agency_id != self.agency_id:
                raise ValidationError({
                    "client": "This client does not belong to the selected agency."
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

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.account_name} ({self.platform})"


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


class Post(models.Model):

    STATUS_CHOICES = [
        ("draft", "Draft"),
        ("pending_approval", "Pending Approval"),
        ("approved", "Approved"),
    ]

    PLATFORM_CHOICES = [
        ("instagram", "Instagram"),
        ("facebook", "Facebook"),
    ]

    client = models.ForeignKey(
        Client,
        on_delete=models.CASCADE,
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


