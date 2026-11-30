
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
