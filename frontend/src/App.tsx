
import { Route, Routes } from "react-router";

import AppLayout from "@/components/layout/app-layout";
import ProtectedRoute from "./components/ProtectedRoute";

import HomePage from "@/pages/HomePage";
import LoginPage from "./pages/LoginPage";
import AdminDashboard from "@/pages/admin/AdminDashboard";

import CalendarPage from "@/pages/admin/main/calendar";
import FormElementsPage from "@/pages/admin/main/forms/form-elements";
import { BlankPage, Error404Page } from "@/pages/admin/main/pages";
import ProfilePage from "@/pages/admin/main/profile";
import BasicTablesPage from "@/pages/admin/main/tables/basic-tables";

import { AuthLayout, SignInPage, SignUpPage } from "@/pages/admin/others/auth";
import BarChartPage from "@/pages/admin/others/charts/bar-chart";
import LineChartPage from "@/pages/admin/others/charts/line-chart";
import Alerts from "@/pages/admin/others/ui-elements/alerts";
import Avatars from "@/pages/admin/others/ui-elements/avatars";
import Badges from "@/pages/admin/others/ui-elements/badges";
import Buttons from "@/pages/admin/others/ui-elements/buttons";
import Images from "@/pages/admin/others/ui-elements/images";
import Videos from "@/pages/admin/others/ui-elements/videos";


import "flatpickr/dist/flatpickr.css";

export default function App() {
  return (
    <Routes>

      {/* PUBLIC ROUTES */}
      <Route path="/" element={<HomePage />} />

      <Route path="/login" element={<LoginPage />} />

      {/* LOGIN ROUTE - Existing template login page for now */}
      <Route element={<AuthLayout />}>
        
        <Route path="/signup" element={<SignUpPage />} />
      </Route>


      {/* ADMIN PROTECTED ROUTES */}
      <Route element={<ProtectedRoute allowedRoles={["Admin"]} />}>
        <Route element={<AppLayout />}>

          <Route path="/admin" element={<AdminDashboard />} />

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
        {/* Manager routes will be added here */}
      </Route>


      {/* CLIENT PROTECTED ROUTES */}
      <Route element={<ProtectedRoute allowedRoles={["Client"]} />}>
        {/* Client routes will be added here */}
      </Route>


      {/* ERROR ROUTES */}
      <Route path="/error-404" element={<Error404Page />} />
      <Route path="*" element={<Error404Page />} />

    </Routes>
  );
}
