
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

import {
  getMyWorkspaces,
  getWorkspaceClients,
  type ClientWorkspace,
  type WorkspaceClient,
} from "@/services/userService";

export default function ViewClientDetails() {
  const { workspaceId } = useParams();

  const [workspace, setWorkspace] = useState<ClientWorkspace | null>(null);
  const [clients, setClients] = useState<WorkspaceClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError("");

        if (!workspaceId || !Number.isInteger(Number(workspaceId))) {
          throw new Error("Invalid workspace ID.");
        }

        const id = Number(workspaceId);

        const [workspaces, workspaceClients] = await Promise.all([
          getMyWorkspaces(),
          getWorkspaceClients(id),
        ]);

        const selectedWorkspace = workspaces.find(
          (item) => item.id === id
        );

        if (!selectedWorkspace) {
          throw new Error("Workspace not found or not assigned to you.");
        }

        setWorkspace(selectedWorkspace);
        setClients(workspaceClients);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load client details."
        );
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [workspaceId]);

  const filteredClients = clients.filter((client) => {
    const query = search.toLowerCase();

    return (
      client.name.toLowerCase().includes(query) ||
      client.email.toLowerCase().includes(query)
    );
  });

  const activeCount = clients.filter(
    (client) => client.is_active
  ).length;

  const inactiveCount = clients.length - activeCount;

  if (loading) {
    return (
      <div className="p-8 text-center text-base text-slate-500">
        Loading client details...
      </div>
    );
  }

  if (error || !workspace) {
    return (
      <div className="space-y-5">
        <Link
          to="/manager/workspaces"
          className="text-base font-semibold text-violet-600 hover:text-violet-800"
        >
          ← Back to Workspaces
        </Link>

        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-base text-red-600">
          {error || "Workspace not found."}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 bg-[#f8f9fc] p-1">

      {/* Header */}
      <section>
        <Link
          to="/manager/workspaces"
          className="inline-flex items-center gap-2 text-base font-semibold text-violet-600 hover:text-violet-800"
        >
          ← Back to Workspaces
        </Link>

        <p className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-violet-600">
          Workspace Details
        </p>

        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          {workspace.name}
        </h1>

        <p className="mt-2 text-base text-slate-500">
          View clients assigned to this workspace.
        </p>
      </section>

      {/* Summary */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-base font-medium text-slate-500">
            Total Clients
          </p>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {clients.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-base font-medium text-slate-500">
            Active Clients
          </p>
          <p className="mt-3 text-3xl font-bold text-emerald-600">
            {activeCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-base font-medium text-slate-500">
            Inactive Clients
          </p>
          <p className="mt-3 text-3xl font-bold text-red-600">
            {inactiveCount}
          </p>
        </div>
      </section>

      {/* Client List */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Assigned Clients
            </h2>

            <p className="mt-1 text-base text-slate-500">
              Clients belonging to {workspace.name}.
            </p>
          </div>

          <input
            type="text"
            placeholder="Search clients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base outline-none focus:border-violet-500 sm:w-72"
          />
        </div>

        {filteredClients.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-lg font-semibold text-slate-700">
              {clients.length === 0
                ? "No clients assigned to this workspace yet."
                : "No matching clients found."}
            </p>

            <p className="mt-2 text-base text-slate-500">
              {clients.length === 0
                ? "Assigned clients will appear here."
                : "Try searching with another name or email."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 p-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredClients.map((client) => (
              <div
                key={client.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-violet-50 text-2xl font-bold text-violet-600">
                    {client.name.charAt(0).toUpperCase()}
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
                      client.is_active
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-600"
                    }`}
                  >
                    {client.is_active ? "Active" : "Inactive"}
                  </span>
                </div>

                <h3 className="mt-5 break-words text-xl font-bold text-slate-900">
                  {client.name}
                </h3>

                <p className="mt-2 break-all text-base text-slate-500">
                  {client.email}
                </p>

                <p className="mt-3 text-sm text-slate-400">
                  Client ID: #{client.id}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="border-t border-slate-100 px-6 py-5 text-base text-slate-500">
          Showing {filteredClients.length} of {clients.length} clients
        </div>
      </section>
    </div>
  );
}
