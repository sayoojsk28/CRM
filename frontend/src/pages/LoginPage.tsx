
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
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#f6f5ff]">
      <CommonNavbar />

      <main className="relative flex flex-1 items-center justify-center px-5 py-12">
        <div className="pointer-events-none absolute -left-40 -top-40 h-[450px] w-[450px] rounded-full bg-violet-200/40 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-40 -right-40 h-[450px] w-[450px] rounded-full bg-blue-200/40 blur-[100px]" />

        <div className="relative z-10 w-full max-w-[520px] rounded-[28px] border border-white/80 bg-white p-8 shadow-[0_25px_80px_rgba(79,70,229,0.10)] sm:p-12">
          <div className="mb-10 text-center">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-2xl text-violet-600">
              ✳
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-[42px]">
              Welcome back
            </h1>

            <p className="mt-4 text-base leading-7 text-slate-500">
              Sign in to access your Camerin workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-7">
            <div>
              <label
                htmlFor="username"
                className="mb-3 block text-base font-semibold text-slate-800"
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
                className="h-[60px] w-full rounded-xl border border-slate-200 bg-slate-50 px-5 text-base text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-3 block text-base font-semibold text-slate-800"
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
                  className="h-[60px] w-full rounded-xl border border-slate-200 bg-slate-50 px-5 pr-20 text-base text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-sm font-bold text-violet-600 hover:text-violet-800"
                >
                  {showPassword ? "HIDE" : "SHOW"}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex h-[60px] w-full items-center justify-center gap-3 rounded-xl bg-violet-600 text-base font-bold text-white shadow-lg shadow-violet-600/20 transition duration-200 hover:-translate-y-0.5 hover:bg-violet-700 hover:shadow-xl active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
              {!loading && <span className="text-xl">→</span>}
            </button>
          </form>

          <div className="mt-10 border-t border-slate-100 pt-7 text-center">
            <Link
              to="/"
              className="text-base font-medium text-slate-500 transition hover:text-violet-600"
            >
              ← Back to Home
            </Link>

            <p className="mt-8 text-sm text-slate-400">
              © {new Date().getFullYear()} Camerin Innovate. All rights reserved.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
