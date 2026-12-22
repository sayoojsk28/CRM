
import { useEffect, useMemo, useState } from "react";
import {
  createUser,
  getUsers,
  getWorkspaces,
  updateUser,
  deactivateUser,
  activateUser,
  type ManagedUser,
  type UserPayload,
  type Workspace,
  
} from "@/services/userService";

const emptyForm = {
  full_name: "",
  username: "",
  email: "",
  password: "",
  role: "Manager" as "Manager" | "Client",
  client_ids: [] as number[],
};

export default function UsersPage() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [form, setForm] = useState(emptyForm);

  const [confirmUser, setConfirmUser] = useState<ManagedUser | null>(null);

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [userData, workspaceData] = await Promise.all([
        getUsers(),
        getWorkspaces(),
      ]);

      setUsers(userData);
      setWorkspaces(workspaceData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load users.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const query = search.toLowerCase();

      const matchesSearch =
        user.full_name.toLowerCase().includes(query) ||
        user.username.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query);

      const matchesRole =
        roleFilter === "All" || user.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const activeCount = users.filter((user) => user.is_active).length;
  const managerCount = users.filter((user) => user.role === "Manager").length;
  const clientCount = users.filter((user) => user.role === "Client").length;

  function openCreateModal() {
    setEditingUser(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  }

  function openEditModal(user: ManagedUser) {
    setEditingUser(user);
    setForm({
      full_name: user.full_name,
      username: user.username,
      email: user.email,
      password: "",
      role: user.role,
      client_ids: user.clients.map((client) => client.id),
    });
    setError("");
    setModalOpen(true);
  }

  function toggleWorkspace(id: number) {
    setForm((previous) => {
      const alreadySelected = previous.client_ids.includes(id);

      return {
        ...previous,
        client_ids: alreadySelected
          ? previous.client_ids.filter((item) => item !== id)
          : previous.role === "Client"
            ? [id]
            : [...previous.client_ids, id],
      };
    });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (form.client_ids.length === 0) {
      setError("Please select at least one workspace.");
      return;
    }

    if (form.role === "Client" && form.client_ids.length !== 1) {
      setError("A Client must have exactly one workspace.");
      return;
    }

    setSaving(true);

    const payload: UserPayload = {
      full_name: form.full_name,
      username: form.username,
      email: form.email,
      role: form.role,
      client_ids: form.client_ids,
      is_active: editingUser?.is_active ?? true,
      ...(form.password ? { password: form.password } : {}),
    };

    try {
      if (editingUser) {
        await updateUser(editingUser.id, payload);
      } else {
        if (!form.password) {
          throw new Error("Password is required for a new user.");
        }

        await createUser(payload);
      }

      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save user.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate() {
    if (!confirmUser) return;

    setSaving(true);
    setError("");

    try {
      await deactivateUser(confirmUser.id);
      setConfirmUser(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to deactivate user.");
    } finally {
      setSaving(false);
    }
  }

  async function handleActivate(user: ManagedUser) {
    setSaving(true);
    setError("");

    try {
      await activateUser(user.id);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to activate user."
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
            Users & Access
          </h1>
          <p className="mt-2 text-lg text-slate-500">
            Manage agency users, roles and workspace assignments.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="rounded-xl bg-violet-600 px-5 py-3 text-lg font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-700"
        >
          + Add User
        </button>
      </section>

      {/* Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Users", value: users.length, color: "text-slate-900" },
          { label: "Managers", value: managerCount, color: "text-blue-600" },
          { label: "Clients", value: clientCount, color: "text-violet-600" },
          { label: "Active Users", value: activeCount, color: "text-emerald-600" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm"
          >
            <p className="text-lg font-medium text-slate-500">{item.label}</p>
            <p className={`mt-3 text-3xl font-bold ${item.color}`}>
              {item.value}
            </p>
          </div>
        ))}
      </section>

      {/* User Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">All Users</h2>
            <p className="mt-1 text-lg text-slate-500">
              View and manage registered agency users.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              placeholder="Search users..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-lg outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/10"
            />

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-lg outline-none focus:border-violet-500"
            >
              <option value="All">All Roles</option>
              <option value="Manager">Manager</option>
              <option value="Client">Client</option>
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
            Loading users...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center text-lg text-slate-500">
            No users found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50 text-base uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">User</th>
                  <th className="px-6 py-4 font-semibold">Role</th>
                  <th className="px-6 py-4 font-semibold">Workspaces</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="transition hover:bg-slate-50/70">
                    <td className="px-6 py-5">
                      <p className="font-semibold text-slate-900">
                        {user.full_name || user.username}
                      </p>
                      <p className="mt-1 text-base text-slate-500">
                        {user.email}
                      </p>
                      <p className="mt-1 text-base text-slate-400">
                        @{user.username}
                      </p>
                    </td>

                    <td className="px-6 py-5">
                      <span className={`rounded-lg px-3 py-1.5 text-base font-semibold ${
                        user.role === "Manager"
                          ? "bg-blue-50 text-blue-600"
                          : "bg-violet-50 text-violet-600"
                      }`}>
                        {user.role}
                      </span>
                    </td>

                    <td className="px-6 py-5">
                      <div className="flex max-w-[280px] flex-wrap gap-1.5">
                        {user.clients.map((client) => (
                          <span
                            key={client.id}
                            className="rounded-md bg-slate-100 px-2 py-1 text-base text-slate-600"
                          >
                            {client.name}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="px-6 py-5">
                      <span className={`rounded-full px-3 py-1.5 text-base font-semibold ${
                        user.is_active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-600"
                      }`}>
                        {user.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    
<td className="px-6 py-5">
  <div className="flex justify-end gap-2">
    {user.is_active ? (
      <>
        <button
          onClick={() => openEditModal(user)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-base font-semibold text-slate-600 transition hover:border-violet-300 hover:text-violet-600"
        >
          Edit
        </button>

        <button
          onClick={() => setConfirmUser(user)}
          className="rounded-lg border border-red-100 px-3 py-2 text-base font-semibold text-red-600 transition hover:bg-red-50"
        >
          Deactivate
        </button>
      </>
    ) : (
      <button
        onClick={() => handleActivate(user)}
        className="rounded-lg border border-emerald-100 px-3 py-2 text-base font-semibold text-emerald-600 transition hover:bg-emerald-50"
      >
        Activate
      </button>
    )}
  </div>
</td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-slate-100 px-6 py-4 text-base text-slate-400">
          Showing {filteredUsers.length} of {users.length} users
        </div>
      </section>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-auto w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingUser ? "Edit User" : "Create New User"}
                </h2>
                <p className="mt-1 text-lg text-slate-500">
                  Enter user details and assign workspaces.
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-xl text-slate-400 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-2 block text-lg font-semibold text-slate-700">
                  Full Name
                </label>
                <input
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-lg outline-none focus:border-violet-500"
                  placeholder="Enter full name"
                />
              </div>

              <div>
                <label className="mb-2 block text-lg font-semibold text-slate-700">
                  Username
                </label>
                <input
                  required
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-lg outline-none focus:border-violet-500"
                  placeholder="Enter username"
                />
              </div>

              <div>
                <label className="mb-2 block text-lg font-semibold text-slate-700">
                  Email
                </label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-lg outline-none focus:border-violet-500"
                  placeholder="Enter email address"
                />
              </div>

              <div>
                <label className="mb-2 block text-lg font-semibold text-slate-700">
                  Password {editingUser && "(Leave blank to keep current password)"}
                </label>
                <input
                  required={!editingUser}
                  type="password"
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-lg outline-none focus:border-violet-500"
                  placeholder={editingUser ? "Optional new password" : "Minimum 8 characters"}
                />
              </div>

              <div>
                <label className="mb-2 block text-lg font-semibold text-slate-700">
                  Role
                </label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({
                    ...form,
                    role: e.target.value as "Manager" | "Client",
                    client_ids: [],
                  })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-lg outline-none focus:border-violet-500"
                >
                  <option value="Manager">Manager</option>
                  <option value="Client">Client</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-lg font-semibold text-slate-700">
                  Assign Workspaces
                  <span className="ml-2 font-normal text-slate-400">
                    {form.role === "Manager" ? "(Select one or more)" : "(Select one)"}
                  </span>
                </label>

                <div className="max-h-40 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-3">
                  {workspaces.length === 0 ? (
                    <p className="text-lg text-slate-500">
                      No workspaces available.
                    </p>
                  ) : (
                    workspaces.map((workspace) => (
                      <label
                        key={workspace.id}
                        className="flex cursor-pointer items-center gap-3 rounded-lg p-2 text-lg text-slate-700 hover:bg-slate-50"
                      >
                        <input
                          type={form.role === "Manager" ? "checkbox" : "radio"}
                          name="workspace"
                          checked={form.client_ids.includes(workspace.id)}
                          onChange={() => toggleWorkspace(workspace.id)}
                          className="h-4 w-4 accent-violet-600"
                        />
                        {workspace.name}
                      </label>
                    ))
                  )}
                </div>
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
                  {saving ? "Saving..." : editingUser ? "Save Changes" : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deactivation Confirmation */}
      {confirmUser && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-7 shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900">
              Deactivate User?
            </h2>
            <p className="mt-3 text-lg leading-6 text-slate-500">
              Are you sure you want to deactivate{" "}
              <strong>{confirmUser.full_name}</strong>? This user will no longer
              be able to log in.
            </p>

            <div className="mt-7 flex justify-end gap-3">
              <button
                onClick={() => setConfirmUser(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-lg font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                onClick={handleDeactivate}
                disabled={saving}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-lg font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {saving ? "Processing..." : "Deactivate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
