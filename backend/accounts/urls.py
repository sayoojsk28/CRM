
from django.urls import path

from .views import (
    AgencyDetailAPIView,
    CampaignPostDetailAPIView,
    CampaignPostListCreateAPIView,
    LoginAPIView,
    AdminUserListCreateAPIView,
    AdminUserDetailAPIView,
    MetaPageSelectionAPIView,
    MyWorkspacesAPIView,
    BrandProfileAPIView,
    ManagerSocialMediaAccountAPIView,
    ManagerSocialMediaAccountDetailAPIView,
    ManagerPostListCreateAPIView,
    ManagerPostDetailAPIView,
    CampaignListCreateAPIView,
    CampaignDetailAPIView,
    ContentPlanListCreateAPIView,
    ContentPlanDetailAPIView,
    PublishPostAPIView,
    WorkspaceClientsAPIView,
    NotificationListAPIView,
    NotificationReadAPIView,
    NotificationReadAllAPIView,
    ClientListCreateAPIView,
    ClientDetailAPIView,
    ClientPostApproveAPIView,
    ClientPostDeclineAPIView,
    ClientPostListAPIView,
    MetaOAuthStartAPIView,
    MetaOAuthCallbackAPIView,
    AuditLogAPIView,
    LogoutAPIView,
    ManagerAuditLogAPIView,
    PasswordChangeAPIView,
    ClientApprovedPostListAPIView,
    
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
        path(
        "clients/<int:client_id>/content-plans/",
        ContentPlanListCreateAPIView.as_view(),
        name="content-plan-list-create"
    ),
    path(
        "clients/<int:client_id>/content-plans/<int:plan_id>/",
        ContentPlanDetailAPIView.as_view(),
        name="content-plan-detail"
    ),
#     path(
#     "workspaces/<int:agency_id>/clients/",
#     WorkspaceClientsAPIView.as_view(),
#     name="workspace-clients",
# ),
    path(
    "workspaces/<int:workspace_id>/clients/",
    WorkspaceClientsAPIView.as_view(),
    name="workspace-clients",
    ),
    path(
        "notifications/",
        NotificationListAPIView.as_view(),
        name="notification-list",
    ),
    path(
        "notifications/<int:pk>/read/",
        NotificationReadAPIView.as_view(),
        name="notification-read",
    ),
    path(
        "notifications/read-all/",
        NotificationReadAllAPIView.as_view(),
        name="notification-read-all",
    ),
    path(
    "client/posts/",
    ClientPostListAPIView.as_view(),
    name="client-post-list"
    ),
    path(
    "client/posts/<int:post_id>/approve/",
    ClientPostApproveAPIView.as_view(),
    name="client-post-approve"
    ),
    path(
    "client/posts/<int:post_id>/decline/",
    ClientPostDeclineAPIView.as_view(),
    name="client-post-decline"
    ),
    path(
    "clients/<int:client_id>/social/meta/connect/",
    MetaOAuthStartAPIView.as_view(),
    name="meta-oauth-start"
    ),
    path(
    "social/meta/callback/",
    MetaOAuthCallbackAPIView.as_view(),
    name="meta-oauth-callback"
    ),
    path(
    "clients/<int:client_id>/social/meta/select-page/",
    MetaPageSelectionAPIView.as_view(),
    name="meta-page-select"
    ),
    path(
    "clients/<int:client_id>/posts/<int:post_id>/publish/",
    PublishPostAPIView.as_view(),
    name="manager-post-publish"
    ),
    path("audit-logs/", AuditLogAPIView.as_view(), name="audit-logs"),
    path("logout/", LogoutAPIView.as_view(), name="logout"),
    path(
    "manager/audit-logs/",
    ManagerAuditLogAPIView.as_view(),
    name="manager-audit-logs",
    ),
    path(
    "change-password/",
    PasswordChangeAPIView.as_view(),
    name="change-password"
    ),
    path(
    "client/approved-posts/",
    ClientApprovedPostListAPIView.as_view(),
    name="client-approved-post-list"
    ),
   

]  
