
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  getMyWorkspaces,
  type ClientWorkspace,
} from "@/services/userService";

export default function ManagerWorkspacesPage() {
  const [workspaces, setWorkspaces] = useState<ClientWorkspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function loadWorkspaces() {
      try {
        setLoading(true);
        setError("");

        const data = await getMyWorkspaces();
        setWorkspaces(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load workspaces."
        );
      } finally {
        setLoading(false);
      }
    }

    loadWorkspaces();
  }, []);

  const filteredWorkspaces = useMemo(() => {
    const query = search.toLowerCase();

    return workspaces.filter(
      (workspace) =>
        workspace.name.toLowerCase().includes(query) ||
        workspace.email.toLowerCase().includes(query)
    );
  }, [workspaces, search]);

  const activeCount = workspaces.filter(
    (workspace) => workspace.is_active
  ).length;

  const inactiveCount = workspaces.length - activeCount;

  return (
    <div className="min-h-screen space-y-8 bg-[#f8f9fc] p-1">
      {/* Header */}
      <section>
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-violet-600">
          Manager Workspace
        </p>

        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          My Client Workspaces
        </h1>

        <p className="mt-2 text-base text-slate-500">
          View and access your assigned client workspaces.
        </p>
      </section>

      {/* Summary */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            label: "Total Workspaces",
            value: workspaces.length,
            color: "text-slate-900",
          },
          {
            label: "Active Workspaces",
            value: activeCount,
            color: "text-emerald-600",
          },
          {
            label: "Inactive Workspaces",
            value: inactiveCount,
            color: "text-red-600",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <p className="text-base font-medium text-slate-500">
              {item.label}
            </p>
            <p className={`mt-3 text-3xl font-bold ${item.color}`}>
              {item.value}
            </p>
          </div>
        ))}
      </section>

      {/* Workspace List */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Assigned Workspaces
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Your assigned client companies.
            </p>
          </div>

          <input
            type="text"
            placeholder="Search workspaces..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-violet-500 sm:w-72"
          />
        </div>

        {error && (
          <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center text-slate-500">
            Loading workspaces...
          </div>
        ) : filteredWorkspaces.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            {workspaces.length === 0
              ? "No workspaces have been assigned to you yet."
              : "No matching workspaces found."}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredWorkspaces.map((workspace) => (
              <div
                key={workspace.id}
                className="rounded-2xl border border-slate-200 p-5 transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-50 text-xl font-bold text-violet-600">
                    {workspace.name.charAt(0).toUpperCase()}
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      workspace.is_active
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-600"
                    }`}
                  >
                    {workspace.is_active ? "Active" : "Inactive"}
                  </span>
                </div>

                <h3 className="mt-5 text-xl font-bold text-slate-900">
                  {workspace.name}
                </h3>

                <p className="mt-2 break-all text-sm text-slate-500">
                  {workspace.email}
                </p>

                <p className="mt-2 text-xs text-slate-400">
                  Workspace ID: #{workspace.id}
                </p>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  {workspace.is_active ? (
                    <Link
                      to="/manager/brand-profiles"
                      className="inline-flex items-center gap-2 text-sm font-semibold text-violet-600 hover:text-violet-800"
                    >
                      Manage Workspace <span>→</span>
                    </Link>
                  ) : (
                    <span className="text-sm text-slate-400">
                      Workspace inactive
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="border-t border-slate-100 px-6 py-4 text-sm text-slate-400">
          Showing {filteredWorkspaces.length} of {workspaces.length} workspaces
        </div>
      </section>
    </div>
  );
}
