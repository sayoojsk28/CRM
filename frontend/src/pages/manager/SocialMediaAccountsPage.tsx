
import { useEffect, useState } from "react";
import {
  getMyWorkspaces,
  getSocialMediaAccounts,
  deleteSocialMediaAccount,
  startMetaConnection,
  getMetaPages,
  selectMetaPage,
  type ClientWorkspace,
  type SocialMediaAccount,
  type MetaPage,
} from "../../services/userService";

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-transparent px-4 py-3 text-base text-gray-800 outline-none focus:border-brand-500 dark:border-gray-700 dark:text-white";

export default function SocialMediaAccountsPage() {
  const [workspaces, setWorkspaces] = useState<ClientWorkspace[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [accounts, setAccounts] = useState<SocialMediaAccount[]>([]);

  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Meta integration states
  const [metaPages, setMetaPages] = useState<MetaPage[]>([]);
  const [selectedPageId, setSelectedPageId] = useState("");
  const [metaLoading, setMetaLoading] = useState(false);
  const [metaSaving, setMetaSaving] = useState(false);
  const [showPageSelection, setShowPageSelection] = useState(false);

  // Load workspaces and preserve callback workspace
  useEffect(() => {
    async function loadWorkspaces() {
      try {
        const data = await getMyWorkspaces();
        setWorkspaces(data);

        const params = new URLSearchParams(window.location.search);
        const callbackClientId = Number(params.get("client_id"));

        if (
          callbackClientId &&
          data.some((workspace) => workspace.id === callbackClientId)
        ) {
          setSelectedId(callbackClientId);
        } else if (data.length > 0) {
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

  // Load accounts whenever workspace changes
  useEffect(() => {
    if (!selectedId) return;

    let cancelled = false;

    async function loadAccounts() {
      setLoading(true);
      setError("");
      setSuccess("");
      setAccounts([]);

      try {
        const data = await getSocialMediaAccounts(selectedId!);

        if (!cancelled) {
          setAccounts(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load social media accounts."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAccounts();

    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  // Handle Meta OAuth callback
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const metaStatus = params.get("meta");

    if (!metaStatus) return;

    if (metaStatus === "error") {
      setError(
        params.get("message") || "Facebook connection failed."
      );

      window.history.replaceState(
        {},
        "",
        window.location.pathname
      );

      return;
    }

    if (metaStatus !== "select-page" || !selectedId) return;

    let cancelled = false;

    async function loadMetaPages() {
      setMetaLoading(true);
      setError("");
      setSuccess("");

      try {
        const pages = await getMetaPages(selectedId!);

        if (cancelled) return;

        setMetaPages(pages);
        setSelectedPageId(pages[0]?.id ?? "");
        setShowPageSelection(true);

        if (pages.length === 0) {
          setError("No Facebook Pages are available for this account.");
        }
      } catch (err) {
        if (cancelled) return;

        setError(
          err instanceof Error
            ? err.message
            : "Failed to load Facebook Pages."
        );
      } finally {
        if (!cancelled) {
          setMetaLoading(false);

          window.history.replaceState(
            {},
            "",
            window.location.pathname
          );
        }
      }
    }

    loadMetaPages();

    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  // Delete connected account
  async function handleDelete(accountId: number) {
    if (!selectedId) return;

    const confirmed = window.confirm(
      "Are you sure you want to disconnect this social media account?"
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

      setSuccess("Social media account disconnected successfully!");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to disconnect account."
      );
    } finally {
      setDeletingId(null);
    }
  }

  // Start Meta OAuth
  async function handleMetaConnect() {
    if (!selectedId) return;

    setMetaLoading(true);
    setError("");
    setSuccess("");

    try {
      const data = await startMetaConnection(selectedId);

      if (!data.authorization_url) {
        throw new Error("Meta authorization URL was not received.");
      }

      window.location.assign(data.authorization_url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to start Facebook connection."
      );
      setMetaLoading(false);
    }
  }

  // Save selected Facebook Page and linked Instagram account
  async function handleMetaPageSelection() {
    if (!selectedId || !selectedPageId) return;

    setMetaSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await selectMetaPage(selectedId, selectedPageId);

      setSuccess(result.detail);
      setShowPageSelection(false);
      setMetaPages([]);
      setSelectedPageId("");

      const updatedAccounts = await getSocialMediaAccounts(selectedId);
      setAccounts(updatedAccounts);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save selected Facebook Page."
      );
    } finally {
      setMetaSaving(false);
    }
  }

  if (loading && workspaces.length === 0) {
    return <div className="p-6 text-lg">Loading workspaces...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-semibold text-gray-800 dark:text-white">
            Social Media Accounts
          </h2>
          <p className="mt-2 text-base text-gray-500">
            Connect and manage Instagram and Facebook accounts for your client workspaces.
          </p>
        </div>

        {workspaces.length > 0 && (
          <button
            type="button"
            onClick={handleMetaConnect}
            disabled={metaLoading}
            className="rounded-lg bg-blue-600 px-6 py-3 text-base font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {metaLoading ? "Connecting..." : "Connect with Facebook"}
          </button>
        )}
      </div>

      {/* Workspace Selection */}
      {workspaces.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-6 text-lg dark:border-gray-800 dark:bg-white/[0.03]">
          No active client workspaces assigned to you.
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
            <label className="mb-3 block text-base font-semibold text-gray-700 dark:text-gray-300">
              Select Client Workspace
            </label>

            <select
              value={selectedId ?? ""}
              onChange={(e) => {
                setSelectedId(Number(e.target.value));
                setShowPageSelection(false);
                setMetaPages([]);
                setSelectedPageId("");
              }}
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
            <div className="rounded-lg bg-red-50 p-4 text-base text-red-600">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-lg bg-green-50 p-4 text-base text-green-700">
              {success}
            </div>
          )}

          {/* Meta Page Selection */}
          {showPageSelection && (
            <div className="space-y-5 rounded-xl border border-blue-200 bg-white p-6 dark:border-blue-900 dark:bg-white/[0.03]">
              <div>
                <h3 className="text-xl font-semibold text-gray-800 dark:text-white">
                  Select Facebook Page
                </h3>
                <p className="mt-2 text-base text-gray-500">
                  Choose the Page you want to connect to this workspace.
                  Its linked Instagram account will also be connected.
                </p>
              </div>

              {metaPages.length > 0 ? (
                <>
                  <div>
                    <label className="mb-3 block text-base font-semibold text-gray-700 dark:text-gray-300">
                      Available Facebook Pages
                    </label>

                    <select
                      value={selectedPageId}
                      onChange={(e) => setSelectedPageId(e.target.value)}
                      className={inputClass}
                    >
                      {metaPages.map((page) => (
                        <option key={page.id} value={page.id}>
                          {page.name}
                          {page.instagram_account
                            ? " (Instagram linked)"
                            : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  {metaPages.find(
                    (page) => page.id === selectedPageId
                  )?.instagram_account && (
                    <p className="text-base text-green-600">
                      A linked Instagram account was detected. It will also
                      be connected automatically.
                    </p>
                  )}

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleMetaPageSelection}
                      disabled={!selectedPageId || metaSaving}
                      className="rounded-lg bg-blue-600 px-6 py-3 text-base font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {metaSaving ? "Connecting Accounts..." : "Connect Selected Page"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowPageSelection(false);
                        setMetaPages([]);
                        setSelectedPageId("");
                      }}
                      disabled={metaSaving}
                      className="rounded-lg border border-gray-300 px-5 py-3 text-base font-semibold text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
                    >
                      Cancel
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-base text-gray-500">
                  No Facebook Pages available.
                </p>
              )}
            </div>
          )}

          {metaLoading && (
            <p className="text-base text-gray-500">
              Loading Facebook Pages...
            </p>
          )}

          {/* Connected Accounts */}
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-xl font-semibold text-gray-800 dark:text-white">
                Connected Accounts
              </h3>

              <span className="rounded-lg bg-gray-100 px-3 py-2 text-base font-semibold text-gray-600 dark:bg-white/[0.05] dark:text-gray-300">
                {accounts.length} Accounts
              </span>
            </div>

            {loading ? (
              <p className="p-4 text-base text-gray-500">
                Loading social media accounts...
              </p>
            ) : accounts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center dark:border-gray-700 dark:bg-white/[0.03]">
                <p className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                  No social media accounts connected yet.
                </p>
                <p className="mt-2 text-base text-gray-500">
                  Use Connect with Facebook to connect your Facebook Page and its linked Instagram account.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {accounts.map((account) => (
                  <div
                    key={account.id}
                    className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-white/[0.03]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-14 w-14 items-center justify-center rounded-xl text-xl font-bold ${
                            account.platform === "instagram"
                              ? "bg-pink-50 text-pink-600"
                              : "bg-blue-50 text-blue-600"
                          }`}
                        >
                          {account.platform === "instagram" ? "IG" : "f"}
                        </div>

                        <div>
                          <h4 className="text-lg font-semibold text-gray-800 dark:text-white">
                            {account.account_name}
                          </h4>
                          <p className="text-base capitalize text-gray-500">
                            {account.platform}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
                          account.is_active
                            ? "bg-green-50 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {account.is_active ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="mt-5 space-y-3 text-base">
                      <p className="text-gray-600 dark:text-gray-300">
                        <span className="font-semibold">Username:</span>{" "}
                        @{account.username}
                      </p>

                      {account.profile_url && (
                        <a
                          href={account.profile_url}
                          target="_blank"
                          rel="noreferrer"
                          className="block truncate text-base font-medium text-brand-500 hover:underline"
                        >
                          View Profile
                        </a>
                      )}

                      {account.account_id && (
                        <p className="break-all text-gray-500">
                          <span className="font-semibold">Account ID:</span>{" "}
                          {account.account_id}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 border-t border-gray-100 pt-4 dark:border-gray-800">
                      <button
                        type="button"
                        onClick={() => handleDelete(account.id)}
                        disabled={deletingId === account.id}
                        className="w-full rounded-lg border border-red-200 px-3 py-3 text-base font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        {deletingId === account.id ? "Disconnecting..." : "Disconnect Account"}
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
