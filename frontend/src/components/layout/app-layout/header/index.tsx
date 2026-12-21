
import NotificationDropdown from "@/components/shared/header/notification-dropdown";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useNavigate } from "react-router";
import { logoutUser } from "@/services/auth.ts";

export default function AppHeader() {
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    const accessToken = localStorage.getItem("accessToken");

    try {
      if (accessToken) {
        await logoutUser(accessToken);
      }
    } catch (error) {
      console.error("Logout API error:", error);
    } finally {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("user");

      setShowLogoutDialog(false);
      navigate("/", { replace: true });
    }
  };

  return (
    <>
      <header className="sticky top-0 z-50 flex w-full shrink-0 border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="flex w-full items-center justify-end gap-4 px-5 py-4 sm:px-6">
          <NotificationDropdown />

          <Button
            variant="outline"
            onClick={() => setShowLogoutDialog(true)}
            className="gap-2 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
          >
            Sign Out
          </Button>
        </div>
      </header>

      {showLogoutDialog && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-gray-900"
          >
            <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400">
              <span className="text-2xl">!</span>
            </div>

            <h2
              id="logout-title"
              className="text-xl font-semibold text-gray-900 dark:text-white"
            >
              Confirm Sign Out
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
              Are you sure you want to sign out of your account?
            </p>

            <div className="mt-7 flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setShowLogoutDialog(false)}
              >
                Cancel
              </Button>

              <Button
                onClick={handleLogout}
                className="bg-red-600 text-white hover:bg-red-700"
              >
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
