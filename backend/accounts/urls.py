
from django.urls import path

from .views import (
    AgencyDetailAPIView,
    CampaignPostDetailAPIView,
    CampaignPostListCreateAPIView,
    ClientListCreateAPIView,
    ClientDetailAPIView,
    LoginAPIView,
    AdminUserListCreateAPIView,
    AdminUserDetailAPIView,
    MyWorkspacesAPIView,
    BrandProfileAPIView,
    ManagerSocialMediaAccountAPIView,
    ManagerSocialMediaAccountDetailAPIView,
    ManagerPostListCreateAPIView,
    ManagerPostDetailAPIView,
    CampaignListCreateAPIView,
    CampaignDetailAPIView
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
    path(
    "clients/<int:pk>/",
    ClientDetailAPIView.as_view(),
    name="client-detail"
    ),
    path(
    "clients/<int:client_id>/brand-profile/",
    BrandProfileAPIView.as_view(),
    name="brand-profile",
    ),
    path(
    "clients/<int:client_id>/social-accounts/",
    ManagerSocialMediaAccountAPIView.as_view(),
    name="social-account-list-create"
    ),
    path(
    "clients/<int:client_id>/social-accounts/<int:account_id>/",
    ManagerSocialMediaAccountDetailAPIView.as_view(),
    name="social-account-detail"
    ),
    path(
    "clients/<int:client_id>/posts/",
    ManagerPostListCreateAPIView.as_view(),
    name="manager-post-list-create"
    ),

    path(
    "clients/<int:client_id>/posts/<int:post_id>/",
    ManagerPostDetailAPIView.as_view(),
    name="manager-post-detail"
    ),
    path(
        "clients/<int:client_id>/campaigns/",
        CampaignListCreateAPIView.as_view(),
        name="campaign-list-create"
    ),
    path(
        "clients/<int:client_id>/campaigns/<int:campaign_id>/",
        CampaignDetailAPIView.as_view(),
        name="campaign-detail"
    ),
    path(
        "clients/<int:client_id>/campaigns/<int:campaign_id>/posts/",
        CampaignPostListCreateAPIView.as_view(),
        name="campaign-post-list-create"
    ),
    path(
        "clients/<int:client_id>/campaigns/<int:campaign_id>/posts/<int:post_id>/",
        CampaignPostDetailAPIView.as_view(),
        name="campaign-post-detail"
    ),
]  
