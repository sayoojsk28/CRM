
import { Route, Routes } from "react-router";

import AppLayout from "@/components/layout/app-layout";
import ProtectedRoute from "./components/ProtectedRoute";

import HomePage from "@/pages/HomePage";
import LoginPage from "./pages/LoginPage";
import AdminDashboard from "./pages/admin/AdminDashboard";

import CalendarPage from "@/pages/admin/main/calendar";
import FormElementsPage from "@/pages/admin/main/forms/form-elements";
import { BlankPage, Error404Page } from "@/pages/admin/main/pages";
import ProfilePage from "@/pages/admin/main/profile";
import BasicTablesPage from "@/pages/admin/main/tables/basic-tables";

import { AuthLayout, SignUpPage } from "@/pages/admin/others/auth";
import BarChartPage from "@/pages/admin/others/charts/bar-chart";
import LineChartPage from "@/pages/admin/others/charts/line-chart";
import Alerts from "@/pages/admin/others/ui-elements/alerts";
import Avatars from "@/pages/admin/others/ui-elements/avatars";
import Badges from "@/pages/admin/others/ui-elements/badges";
import Buttons from "@/pages/admin/others/ui-elements/buttons";
import Images from "@/pages/admin/others/ui-elements/images";
import Videos from "@/pages/admin/others/ui-elements/videos";

import UsersPage from "@/pages/admin/users/UsersPage";
import ClientWorkspacesPage from "@/pages/admin/users/ClientWorkspacesPage";

import ManagerDashboard from "@/pages/manager/ManagerDashboard";
import BrandProfilesPage from "./pages/manager/BrandProfilesPage";
import SocialMediaAccountsPage from "./pages/manager/SocialMediaAccountsPage";
import ManagerWorkspacesPage from "./pages/manager/ManagerWorkspacesPage";
import CreatePost from "./pages/manager/CreatePost";
import ViewPosts from "./pages/manager/ViewPosts";
import ViewSelectedPost from "./pages/manager/ViewSelectedPost";
import "flatpickr/dist/flatpickr.css";
import AdminCampaignsPage from "@/pages/admin/users/CampaignsPage";
import AdminCampaignDetailsPage from "@/pages/admin/users/CampaignDetailsPage";

import ManagerCampaignsPage from "@/pages/manager/CampaignsPage";
import ManagerCampaignDetailsPage from "@/pages/manager/CampaignDetailsPage";
import ContentPlanningPage from "@/pages/manager/ContentPlanningPage";
import ContentCalendarPage from "@/pages/manager/ContentCalendarPage";
import ClientDashboard from "@/pages/client/ClientDashboard";
import CheckPosts from "@/pages/client/CheckPosts";
import ApprovalsPage from "@/pages/manager/ApprovalsPage";
import AuditLogsPage from "./pages/admin/users/AuditLogsPage";
import ManagerAuditLogsPage from "./pages/manager/ManagerAuditLogsPage";
import ChangePasswordPage from "@/pages/admin/users/ChangePasswordPage";
import ManagerChangePassword from "@/pages/manager/ManagerChangePassword";
import ClientChangePassword from "@/pages/client/ClientChangePassword";
import ApprovedPosts from "@/pages/client/ApprovedPosts";
import ClientContentCalendar from "@/pages/client/ClientContentCalendar";
import ClientCampaigns from "@/pages/client/ClientCampaigns";
import ClientCampaignPosts from "@/pages/client/ClientCampaignPosts";
import AdminSocialAccounts from "@/pages/admin/AdminSocialAccounts";
import ReportsAnalytics from "@/pages/admin/ReportsAnalytics";
import AdminPostActivity from "@/pages/admin/AdminPostActivity";
import ViewClientDetails from "./pages/manager/ViewClientDetails";

export default function App() {
  return (
    <Routes>
      {/* PUBLIC ROUTES */}
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />

      {/* AUTH ROUTES */}
      <Route element={<AuthLayout />}>
        <Route path="/signup" element={<SignUpPage />} />
      </Route>

      {/* ADMIN PROTECTED ROUTES */}
      <Route element={<ProtectedRoute allowedRoles={["Admin"]} />}>
        <Route element={<AppLayout />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<UsersPage />} />
          <Route
            path="/admin/workspaces"
            element={<ClientWorkspacesPage />}
          />
          <Route
  path="/admin/campaigns"
  element={<AdminCampaignsPage />}
/>
<Route
  path="/admin/campaigns/:campaignId"
  element={<AdminCampaignDetailsPage />}
/>
<Route
  path="/admin/audit-logs"
  element={<AuditLogsPage />}
/>
<Route
  path="/admin/change-password"
  element={<ChangePasswordPage />}
/>
<Route
  path="/admin/social-accounts"
  element={<AdminSocialAccounts />}
/>
<Route
  path="/admin/reports"
  element={<ReportsAnalytics />}
/>
<Route
  path="/admin/post-activity"
  element={<AdminPostActivity />}
/>

          {/* Existing template pages */}
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/blank" element={<BlankPage />} />
          <Route path="/form-elements" element={<FormElementsPage />} />
          <Route path="/basic-tables" element={<BasicTablesPage />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/avatars" element={<Avatars />} />
          <Route path="/badge" element={<Badges />} />
          <Route path="/buttons" element={<Buttons />} />
          <Route path="/images" element={<Images />} />
          <Route path="/videos" element={<Videos />} />
          <Route path="/line-chart" element={<LineChartPage />} />
          <Route path="/bar-chart" element={<BarChartPage />} />
        </Route>
      </Route>

      {/* MANAGER PROTECTED ROUTES */}
      <Route element={<ProtectedRoute allowedRoles={["Manager"]} />}>
        <Route element={<AppLayout />}>
          <Route path="/manager" element={<ManagerDashboard />} />
          <Route
            path="/manager/brand-profiles"
            element={<BrandProfilesPage />}
          />
          <Route
            path="/manager/social-accounts"
            element={<SocialMediaAccountsPage />}
          />
          <Route
            path="/manager/workspaces"
            element={<ManagerWorkspacesPage />}
          />
          <Route
             path="/manager/create-post"
              element={<CreatePost />}
          />
          <Route
  path="/manager/create-post/:clientId/:postId?"
  element={<CreatePost />}
/>
          <Route path="/manager/posts" element={<ViewPosts />} />
          <Route
  path="/manager/posts/:clientId/:postId"
  element={<ViewSelectedPost />}
/>
<Route
  path="/manager/campaigns"
  element={<ManagerCampaignsPage />}
/>
<Route
  path="/manager/campaigns/:campaignId"
  element={<ManagerCampaignDetailsPage />}
/>
<Route
  path="/manager/content-planning"
  element={<ContentPlanningPage />}
/>
<Route
  path="/manager/content-calendar"
  element={<ContentCalendarPage />}
/>
<Route
  path="/manager/approvals"
  element={<ApprovalsPage />}
/>
<Route
  path="/manager/audit-logs"
  element={<ManagerAuditLogsPage />}
/>
<Route
  path="/manager/change-password"
  element={<ChangePasswordPage />}
/>
<Route
  path="/manager/change-password"
  element={<ManagerChangePassword />}
/>
<Route
  path="/manager/workspaces/:workspaceId/clients"
  element={<ViewClientDetails />}
/>

        </Route>
      </Route>

      {/* CLIENT PROTECTED ROUTES */}
{/* CLIENT PROTECTED ROUTES */}
<Route element={<ProtectedRoute allowedRoles={["Client"]} />}>
  <Route element={<AppLayout />}>
    <Route path="/client" element={<ClientDashboard />} />
    <Route path="/client/check-posts" element={<CheckPosts />} />
    <Route
  path="/client/content-calendar"
  element={<ClientContentCalendar />}
/>
    <Route
  path="/client/change-password"
  element={<ClientChangePassword />}
/>
<Route
  path="/client/approved-posts"
  element={<ApprovedPosts />}
/>
<Route
      path="/client/campaigns"
      element={<ClientCampaigns />}
    />

    <Route
      path="/client/campaigns/:campaignId/posts"
      element={<ClientCampaignPosts />}
    />
  </Route>
</Route>

      {/* ERROR ROUTES */}
      <Route path="/error-404" element={<Error404Page />} />
      <Route path="*" element={<Error404Page />} />
      
    </Routes>
  );
}
