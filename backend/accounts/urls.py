
from django.urls import path

from .views import (
    AgencyDetailAPIView,
    ClientListCreateAPIView,
    LoginAPIView,
    AdminUserListCreateAPIView,
    AdminUserDetailAPIView,
    MyWorkspacesAPIView,
)

urlpatterns = [
    path(
        "agencies/<int:pk>/",
        AgencyDetailAPIView.as_view(),
        name="agency-detail"
    ),

    path(
        "clients/",
        ClientListCreateAPIView.as_view(),
        name="client-list-create"
    ),

    path(
        "login/",
        LoginAPIView.as_view(),
        name="login"
    ),

    path(
        "users/",
        AdminUserListCreateAPIView.as_view(),
        name="admin-user-list-create"
    ),

    path(
        "users/<int:pk>/",
        AdminUserDetailAPIView.as_view(),
        name="admin-user-detail"
    ),
    path(
        "my-workspaces/",
        MyWorkspacesAPIView.as_view(),
        name="my-workspaces",
    ),
]
