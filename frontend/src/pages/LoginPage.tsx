
import { useState } from "react";
import { useNavigate, Link } from "react-router";
import CommonNavbar from "../components/CommonNavbar";
import { loginUser } from "../services/auth";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const data = await loginUser(username, password);
      const role = data.user.role.toLowerCase();

      if (!["admin", "manager", "client"].includes(role)) {
        throw new Error("Your account has an unsupported role.");
      }

      localStorage.setItem("accessToken", data.access);
      localStorage.setItem("refreshToken", data.refresh);
      localStorage.setItem("user", JSON.stringify(data.user));

      navigate(`/${role}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F3F6FA]">
      <CommonNavbar />

      <main className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-[480px] rounded-2xl border border-slate-200/80 bg-white px-8 py-10 shadow-[0_12px_40px_rgba(15,23,42,0.06)] sm:px-11 sm:py-12">

          {/* Header */}
          <div className="mb-9 text-center">
            <img
              src="/camerin-symbol.png"
              alt="Camerin"
              className="mx-auto mb-5 h-16 w-16 object-contain"
            />

            <h1 className="text-4xl font-bold tracking-tight text-slate-800">
              Welcome back
            </h1>

            <p className="mt-3 text-base leading-7 text-slate-500">
              Sign in to access your Camerin workspace.
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label
                htmlFor="username"
                className="mb-2 block text-base font-semibold text-slate-700"
              >
                Username
              </label>

              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                required
                autoComplete="username"
                className="h-14 w-full rounded-lg border border-slate-200 bg-white px-5 text-base text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-base font-semibold text-slate-700"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                  className="h-14 w-full rounded-lg border border-slate-200 bg-white px-5 pr-20 text-base text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500 transition hover:text-blue-600"
                >
                  {showPassword ? "HIDE" : "SHOW"}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-5 py-4 text-base text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-[#315D85] text-base font-semibold text-white shadow-sm transition hover:bg-[#264B6D] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
              {!loading && <span className="text-xl">→</span>}
            </button>
          </form>

          {/* Footer */}
          <div className="mt-9 border-t border-slate-100 pt-7 text-center">
            <Link
              to="/"
              className="text-base font-medium text-slate-500 transition hover:text-[#315D85]"
            >
              ← Back to Home
            </Link>

            <p className="mt-6 text-sm text-slate-400">
              © {new Date().getFullYear()} Camerin Innovate. All rights reserved.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
