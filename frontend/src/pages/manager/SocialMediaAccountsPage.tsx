
import { useEffect, useState } from "react";
import {
  getMyWorkspaces,
  getSocialMediaAccounts,
  createSocialMediaAccount,
  updateSocialMediaAccount,
  deleteSocialMediaAccount,
  type ClientWorkspace,
  type SocialMediaAccount,
  type SocialMediaAccountPayload,
} from "../../services/userService";

const emptyForm: SocialMediaAccountPayload = {
  platform: "instagram",
  account_name: "",
  username: "",
  profile_url: "",
  account_id: "",
  is_active: true,
};

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-transparent px-4 py-3 text-sm text-gray-800 outline-none focus:border-brand-500 dark:border-gray-700 dark:text-white";

export default function SocialMediaAccountsPage() {
  const [workspaces, setWorkspaces] = useState<ClientWorkspace[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [accounts, setAccounts] = useState<SocialMediaAccount[]>([]);
  const [form, setForm] = useState<SocialMediaAccountPayload>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    async function loadWorkspaces() {
      try {
        const data = await getMyWorkspaces();
        setWorkspaces(data);

        if (data.length > 0) {
          setSelectedId(data[0].id);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load workspaces."
        );
      } finally {
        setLoading(false);
      }
    }

    loadWorkspaces();
  }, []);

  useEffect(() => {
    if (!selectedId) return;

    async function loadAccounts() {
      setLoading(true);
      setError("");
      setSuccess("");
      setAccounts([]);
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      try {
        const data = await getSocialMediaAccounts(selectedId);
        setAccounts(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load social media accounts."
        );
      } finally {
        setLoading(false);
      }
    }

    loadAccounts();
  }, [selectedId]);

  function updateField<K extends keyof SocialMediaAccountPayload>(
    key: K,
    value: SocialMediaAccountPayload[K]
  ) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function openAddForm() {
    setForm(emptyForm);
    setEditingId(null);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(account: SocialMediaAccount) {
    setForm({
      platform: account.platform,
      account_name: account.account_name,
      username: account.username,
      profile_url: account.profile_url,
      account_id: account.account_id,
      is_active: account.is_active,
    });

    setEditingId(account.id);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!selectedId) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      if (editingId) {
        const updated = await updateSocialMediaAccount(
          selectedId,
          editingId,
          form
        );

        setAccounts((previous) =>
          previous.map((account) =>
            account.id === updated.id ? updated : account
          )
        );

        setSuccess("Social media account updated successfully!");
      } else {
        const created = await createSocialMediaAccount(selectedId, form);

        setAccounts((previous) => [...previous, created]);
        setSuccess("Social media account added successfully!");
      }

      closeForm();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(accountId: number) {
    if (!selectedId) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this social media account?"
    );

    if (!confirmed) return;

    setDeletingId(accountId);
    setError("");
    setSuccess("");

    try {
      await deleteSocialMediaAccount(selectedId, accountId);

      setAccounts((previous) =>
        previous.filter((account) => account.id !== accountId)
      );

      setSuccess("Social media account deleted successfully!");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete account."
      );
    } finally {
      setDeletingId(null);
    }
  }

  if (loading && workspaces.length === 0) {
    return <div className="p-6">Loading workspaces...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-gray-800 dark:text-white">
            Social Media Accounts
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Manage Instagram and Facebook accounts for your client workspaces.
          </p>
        </div>

        {workspaces.length > 0 && (
          <button
            type="button"
            onClick={openAddForm}
            className="rounded-lg bg-brand-500 px-5 py-3 text-sm font-medium text-white hover:bg-brand-600"
          >
            + Add Account
          </button>
        )}
      </div>

      {/* Workspace Selection */}
      {workspaces.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
          No active client workspaces assigned to you.
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Select Client Workspace
            </label>

            <select
              value={selectedId ?? ""}
              onChange={(e) => setSelectedId(Number(e.target.value))}
              className={inputClass}
            >
              {workspaces.map((workspace) => (
                <option key={workspace.id} value={workspace.id}>
                  {workspace.name}
                </option>
              ))}
            </select>
          </div>

          {/* Messages */}
          {error && (
            <div className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-lg bg-green-50 p-4 text-sm text-green-700">
              {success}
            </div>
          )}

          {/* Account Form */}
          {showForm && (
            <form
              onSubmit={handleSubmit}
              className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
                  {editingId ? "Edit Social Account" : "Add Social Account"}
                </h3>

                <button
                  type="button"
                  onClick={closeForm}
                  className="text-sm text-gray-500 hover:text-gray-800 dark:hover:text-white"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <Field label="Platform" required>
                  <select
                    value={form.platform}
                    onChange={(e) =>
                      updateField(
                        "platform",
                        e.target.value as "instagram" | "facebook"
                      )
                    }
                    className={inputClass}
                  >
                    <option value="instagram">Instagram</option>
                    <option value="facebook">Facebook</option>
                  </select>
                </Field>

                <Field label="Account Name" required>
                  <input
                    required
                    value={form.account_name}
                    onChange={(e) =>
                      updateField("account_name", e.target.value)
                    }
                    className={inputClass}
                    placeholder="e.g. ABC Fashion Official"
                  />
                </Field>

                <Field label="Username" required>
                  <input
                    required
                    value={form.username}
                    onChange={(e) => updateField("username", e.target.value)}
                    className={inputClass}
                    placeholder="e.g. abcfashion"
                  />
                </Field>

                <Field label="Profile URL">
                  <input
                    type="url"
                    value={form.profile_url}
                    onChange={(e) =>
                      updateField("profile_url", e.target.value)
                    }
                    className={inputClass}
                    placeholder="https://..."
                  />
                </Field>

                <Field label="Account ID (Optional)">
                  <input
                    value={form.account_id}
                    onChange={(e) =>
                      updateField("account_id", e.target.value)
                    }
                    className={inputClass}
                    placeholder="Platform account ID"
                  />
                </Field>

                <Field label="Account Status">
                  <label className="flex h-12 items-center gap-3 text-sm text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={form.is_active}
                      onChange={(e) =>
                        updateField("is_active", e.target.checked)
                      }
                      className="h-4 w-4"
                    />
                    Active
                  </label>
                </Field>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-lg border border-gray-300 px-5 py-3 text-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-brand-500 px-6 py-3 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Account"
                      : "Add Account"}
                </button>
              </div>
            </form>
          )}

          {/* Account List */}
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
                Connected Account Records
              </h3>

              <span className="rounded-lg bg-gray-100 px-3 py-1 text-sm font-medium text-gray-600 dark:bg-white/[0.05] dark:text-gray-300">
                {accounts.length} Accounts
              </span>
            </div>

            {loading ? (
              <p className="p-4 text-sm text-gray-500">
                Loading social media accounts...
              </p>
            ) : accounts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center dark:border-gray-700 dark:bg-white/[0.03]">
                <p className="font-medium text-gray-700 dark:text-gray-300">
                  No social media accounts added yet.
                </p>
                <p className="mt-2 text-sm text-gray-500">
                  Add an Instagram or Facebook account to get started.
                </p>
                <button
                  type="button"
                  onClick={openAddForm}
                  className="mt-5 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600"
                >
                  + Add First Account
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {accounts.map((account) => (
                  <div
                    key={account.id}
                    className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-white/[0.03]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-12 w-12 items-center justify-center rounded-xl text-lg font-bold ${
                            account.platform === "instagram"
                              ? "bg-pink-50 text-pink-600"
                              : "bg-blue-50 text-blue-600"
                          }`}
                        >
                          {account.platform === "instagram" ? "IG" : "f"}
                        </div>

                        <div>
                          <h4 className="font-semibold text-gray-800 dark:text-white">
                            {account.account_name}
                          </h4>
                          <p className="text-sm capitalize text-gray-500">
                            {account.platform}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          account.is_active
                            ? "bg-green-50 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {account.is_active ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="mt-5 space-y-2 text-sm">
                      <p className="text-gray-600 dark:text-gray-300">
                        <span className="font-medium">Username:</span>{" "}
                        @{account.username}
                      </p>

                      {account.profile_url && (
                        <a
                          href={account.profile_url}
                          target="_blank"
                          rel="noreferrer"
                          className="block truncate text-brand-500 hover:underline"
                        >
                          View Profile
                        </a>
                      )}

                      {account.account_id && (
                        <p className="break-all text-gray-500">
                          <span className="font-medium">Account ID:</span>{" "}
                          {account.account_id}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 flex gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
                      <button
                        type="button"
                        onClick={() => openEditForm(account)}
                        className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(account.id)}
                        disabled={deletingId === account.id}
                        className="flex-1 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        {deletingId === account.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Field({
  label,
  children,
  required = false,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}
