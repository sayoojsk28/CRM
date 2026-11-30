from django.contrib import admin
from .models import Agency, Client, Membership, Role

admin.site.register(Agency)
admin.site.register(Client)
admin.site.register(Membership)
admin.site.register(Role)
