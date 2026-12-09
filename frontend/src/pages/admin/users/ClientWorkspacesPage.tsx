
import { useEffect, useMemo, useState } from "react";
import {
  createClientWorkspace,
  getClientWorkspaces,
  updateClientWorkspace,
  type ClientWorkspace,
  type ClientWorkspacePayload,
} from "@/services/userService";

const emptyForm = {
  name: "",
  email: "",
};

export default function ClientWorkspacesPage() {
  const [workspaces, setWorkspaces] = useState<ClientWorkspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingWorkspace, setEditingWorkspace] =
    useState<ClientWorkspace | null>(null);
  const [form, setForm] = useState(emptyForm);

  const [confirmWorkspace, setConfirmWorkspace] =
    useState<ClientWorkspace | null>(null);

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const data = await getClientWorkspaces();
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

  useEffect(() => {
    loadData();
  }, []);

  const filteredWorkspaces = useMemo(() => {
    return workspaces.filter((workspace) => {
      const query = search.toLowerCase();

      const matchesSearch =
        workspace.name.toLowerCase().includes(query) ||
        workspace.email.toLowerCase().includes(query) ||
        workspace.managers.some(
          (manager) =>
            manager.full_name.toLowerCase().includes(query) ||
            manager.username.toLowerCase().includes(query)
        );

      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Active" && workspace.is_active) ||
        (statusFilter === "Inactive" && !workspace.is_active);

      return matchesSearch && matchesStatus;
    });
  }, [workspaces, search, statusFilter]);

  const activeCount = workspaces.filter(
    (workspace) => workspace.is_active
  ).length;

  const inactiveCount = workspaces.length - activeCount;

  function openCreateModal() {
    setEditingWorkspace(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  }

  function openEditModal(workspace: ClientWorkspace) {
    setEditingWorkspace(workspace);
    setForm({
      name: workspace.name,
      email: workspace.email,
    });
    setError("");
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    setSaving(true);

    const payload: ClientWorkspacePayload = {
      name: form.name.trim(),
      email: form.email.trim(),
    };

    try {
      if (editingWorkspace) {
        await updateClientWorkspace(editingWorkspace.id, payload);
      } else {
        await createClientWorkspace(payload);
      }

      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save workspace."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus() {
    if (!confirmWorkspace) return;

    setSaving(true);
    setError("");

    try {
      await updateClientWorkspace(confirmWorkspace.id, {
        is_active: !confirmWorkspace.is_active,
      });

      setConfirmWorkspace(null);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update workspace status."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen space-y-8 bg-[#f8f9fc] p-1">

      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-base font-bold uppercase tracking-[0.2em] text-violet-600">
            Administration
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Client Workspaces
          </h1>

          <p className="mt-2 text-lg text-slate-500">
            Manage client companies, workspace details and access status.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="rounded-xl bg-violet-600 px-5 py-3 text-lg font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-700"
        >
          + Add Workspace
        </button>
      </section>

      {/* Summary Cards */}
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
            className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm"
          >
            <p className="text-lg font-medium text-slate-500">
              {item.label}
            </p>

            <p className={`mt-3 text-3xl font-bold ${item.color}`}>
              {item.value}
            </p>
          </div>
        ))}
      </section>

      {/* Workspace Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              All Workspaces
            </h2>

            <p className="mt-1 text-lg text-slate-500">
              View and manage registered client companies.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              placeholder="Search workspaces..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-lg outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/10"
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-lg outline-none focus:border-violet-500"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        {error && !modalOpen && (
          <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-lg text-red-600">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center text-lg text-slate-500">
            Loading workspaces...
          </div>
        ) : filteredWorkspaces.length === 0 ? (
          <div className="p-12 text-center text-lg text-slate-500">
            No workspaces found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-slate-50 text-base uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">
                    Workspace
                  </th>

                  <th className="px-6 py-4 font-semibold">
                    Assigned Managers
                  </th>

                  <th className="px-6 py-4 font-semibold">
                    Status
                  </th>

                  <th className="px-6 py-4 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredWorkspaces.map((workspace) => (
                  <tr
                    key={workspace.id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-6 py-5">
                      <p className="font-semibold text-slate-900">
                        {workspace.name}
                      </p>

                      <p className="mt-1 text-base text-slate-500">
                        {workspace.email}
                      </p>

                      <p className="mt-1 text-sm text-slate-400">
                        Workspace ID: #{workspace.id}
                      </p>
                    </td>

                    <td className="px-6 py-5">
                      <div className="flex max-w-[320px] flex-wrap gap-1.5">
                        {workspace.managers.length === 0 ? (
                          <span className="text-base text-slate-400">
                            No managers assigned
                          </span>
                        ) : (
                          workspace.managers.map((manager) => (
                            <span
                              key={manager.id}
                              title={`@${manager.username}`}
                              className="rounded-md bg-blue-50 px-2 py-1 text-base text-blue-600"
                            >
                              {manager.full_name || manager.username}
                            </span>
                          ))
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-5">
                      <span
                        className={`rounded-full px-3 py-1.5 text-base font-semibold ${
                          workspace.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-600"
                        }`}
                      >
                        {workspace.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-6 py-5">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(workspace)}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-base font-semibold text-slate-600 transition hover:border-violet-300 hover:text-violet-600"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => setConfirmWorkspace(workspace)}
                          className={`rounded-lg border px-3 py-2 text-base font-semibold transition ${
                            workspace.is_active
                              ? "border-red-100 text-red-600 hover:bg-red-50"
                              : "border-emerald-100 text-emerald-600 hover:bg-emerald-50"
                          }`}
                        >
                          {workspace.is_active ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-slate-100 px-6 py-4 text-base text-slate-400">
          Showing {filteredWorkspaces.length} of {workspaces.length} workspaces
        </div>
      </section>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-auto w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl sm:p-8">

            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingWorkspace
                    ? "Edit Workspace"
                    : "Create New Workspace"}
                </h2>

                <p className="mt-1 text-lg text-slate-500">
                  Enter client company details.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                className="text-xl text-slate-400 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-2 block text-lg font-semibold text-slate-700">
                  Company Name
                </label>

                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-lg outline-none focus:border-violet-500"
                  placeholder="Enter company name"
                />
              </div>

              <div>
                <label className="mb-2 block text-lg font-semibold text-slate-700">
                  Company Email
                </label>

                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-lg outline-none focus:border-violet-500"
                  placeholder="Enter company email"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-lg text-red-600">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-lg font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-violet-600 px-5 py-3 text-lg font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingWorkspace
                      ? "Save Changes"
                      : "Create Workspace"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Activate / Deactivate Confirmation */}
      {confirmWorkspace && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-7 shadow-2xl">

            <h2 className="text-lg font-bold text-slate-900">
              {confirmWorkspace.is_active
                ? "Deactivate Workspace?"
                : "Activate Workspace?"}
            </h2>

            <p className="mt-3 text-lg leading-6 text-slate-500">
              Are you sure you want to{" "}
              <strong>
                {confirmWorkspace.is_active
                  ? "deactivate"
                  : "activate"}
              </strong>{" "}
              <strong>{confirmWorkspace.name}</strong>?
              {confirmWorkspace.is_active
                ? " Users assigned to this workspace will lose workspace access."
                : " Assigned users will regain access to this workspace."}
            </p>

            <div className="mt-7 flex justify-end gap-3">
              <button
                onClick={() => setConfirmWorkspace(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-lg font-semibold text-slate-600"
              >
                Cancel
              </button>

              <button
                onClick={handleToggleStatus}
                disabled={saving}
                className={`rounded-xl px-4 py-2.5 text-lg font-semibold text-white disabled:opacity-60 ${
                  confirmWorkspace.is_active
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {saving
                  ? "Processing..."
                  : confirmWorkspace.is_active
                    ? "Deactivate"
                    : "Activate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
