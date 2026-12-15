
import { Navigate, Outlet } from "react-router";

interface ProtectedRouteProps {
  allowedRoles: string[];
}

export default function ProtectedRoute({
  allowedRoles,
}: ProtectedRouteProps) {
  const accessToken = localStorage.getItem("accessToken");
  const storedUser = localStorage.getItem("user");

  const clearAuth = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
  };

  if (!accessToken || !storedUser) {
    clearAuth();
    return <Navigate to="/login" replace />;
  }

  let user;

  try {
    user = JSON.parse(storedUser);
  } catch {
    clearAuth();
    return <Navigate to="/login" replace />;
  }

  const userRole = user?.role?.toLowerCase();

  if (!userRole) {
    clearAuth();
    return <Navigate to="/login" replace />;
  }

  const hasAccess = allowedRoles.some(
    (role) => role.toLowerCase() === userRole
  );

  if (!hasAccess) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
