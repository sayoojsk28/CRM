
import { useState } from "react";
import { changePassword } from "@/services/auth";

export default function ChangePasswordPage() {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const accessToken = localStorage.getItem("accessToken");

    if (!accessToken) {
      setError("Authentication token not found. Please login again.");
      return;
    }

    setLoading(true);

    try {
      await changePassword(
        accessToken,
        oldPassword,
        newPassword,
        confirmPassword
      );

      setSuccess("Your password has been changed successfully.");

      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to change password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const passwordFieldClass =
    "h-14 w-full rounded-xl border border-slate-200 bg-slate-50 px-5 pr-20 text-base text-slate-800 outline-none transition focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10";

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <p className="text-base font-bold uppercase tracking-widest text-violet-600">
          Account Security
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-900">
          Change Password
        </h1>
        <p className="mt-2 text-base leading-7 text-slate-500">
          Update your account password using your current password.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <div className="mb-8 flex items-center gap-4 border-b border-slate-100 pb-7">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-violet-50 text-3xl text-violet-600">
            🔒
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Password Information
            </h2>
            <p className="mt-1 text-base text-slate-500">
              Enter your current and new password below.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-7">
          <div>
            <label className="mb-2 block text-base font-semibold text-slate-700">
              Current Password
            </label>
            <div className="relative">
              <input
                type={showOldPassword ? "text" : "password"}
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="Enter current password"
                autoComplete="current-password"
                required
                className={passwordFieldClass}
              />
              <button
                type="button"
                onClick={() => setShowOldPassword(!showOldPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-violet-600"
              >
                {showOldPassword ? "HIDE" : "SHOW"}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-base font-semibold text-slate-700">
              New Password
            </label>
            <div className="relative">
              <input
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                autoComplete="new-password"
                required
                className={passwordFieldClass}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-violet-600"
              >
                {showNewPassword ? "HIDE" : "SHOW"}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-base font-semibold text-slate-700">
              Confirm New Password
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                autoComplete="new-password"
                required
                className={passwordFieldClass}
              />
              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-violet-600"
              >
                {showConfirmPassword ? "HIDE" : "SHOW"}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-base text-red-600">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-base text-emerald-700">
              {success}
            </div>
          )}

          <div className="flex justify-end border-t border-slate-100 pt-7">
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-violet-600 px-8 py-3.5 text-base font-bold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Updating..." : "Change Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
