
import { useEffect, useMemo, useState } from "react";
import {
  getAdminSocialMediaAccounts,
  type SocialMediaAccount,
} from "@/services/userService";

export default function AdminSocialAccounts() {
  const [accounts, setAccounts] = useState<SocialMediaAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState("all");

  useEffect(() => {
    loadAccounts();
  }, []);

  const loadAccounts = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getAdminSocialMediaAccounts();
      setAccounts(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load social accounts."
      );
    } finally {
      setLoading(false);
    }
  };

  const filteredAccounts = useMemo(() => {
    return accounts.filter((account) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        account.account_name?.toLowerCase().includes(searchText) ||
        account.username?.toLowerCase().includes(searchText) ||
        account.client_name?.toLowerCase().includes(searchText) ||
        account.manager_name?.toLowerCase().includes(searchText);

      const matchesPlatform =
        platformFilter === "all" ||
        account.platform === platformFilter;

      return matchesSearch && matchesPlatform;
    });
  }, [accounts, search, platformFilter]);

  const instagramCount = accounts.filter(
    (account) => account.platform === "instagram"
  ).length;

  const facebookCount = accounts.filter(
    (account) => account.platform === "facebook"
  ).length;

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="min-h-screen space-y-8 bg-[#f8f9fc] p-1">
      {/* Header */}
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-violet-600">
          Administration
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-800">
          Social Accounts
        </h1>
        <p className="mt-1 text-base text-slate-500">
          View social media accounts currently connected by your agency.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <SummaryCard
          title="Total Connected Accounts"
          value={accounts.length}
          description="Active social accounts"
        />
        <SummaryCard
          title="Instagram Accounts"
          value={instagramCount}
          description="Connected Instagram accounts"
        />
        <SummaryCard
          title="Facebook Accounts"
          value={facebookCount}
          description="Connected Facebook accounts"
        />
      </div>

      {/* Accounts Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">
              Connected Accounts
            </h2>
            <p className="mt-1 text-base text-slate-500">
              {filteredAccounts.length} accounts found
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              placeholder="Search accounts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-base outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
            />

            <select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-base text-slate-600 outline-none focus:border-violet-400"
            >
              <option value="all">All Platforms</option>
              <option value="instagram">Instagram</option>
              <option value="facebook">Facebook</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-base text-red-600">
            {error}
            <button
              onClick={loadAccounts}
              className="ml-2 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center text-base text-slate-500">
            Loading social accounts...
          </div>
        ) : filteredAccounts.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-base font-medium text-slate-700">
              No social accounts found
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Connected accounts will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50">
                <tr className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-6 py-4">Social Account</th>
                  <th className="px-6 py-4">Platform</th>
                  <th className="px-6 py-4">Client</th>
                  <th className="px-6 py-4">Manager</th>
                  <th className="px-6 py-4">Connected Date</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredAccounts.map((account) => (
                  <tr key={account.id} className="transition hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <p className="text-base font-semibold text-slate-800">
                        {account.account_name}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        @{account.username}
                      </p>
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-lg px-3 py-1.5 text-sm font-semibold ${
                          account.platform === "instagram"
                            ? "bg-pink-50 text-pink-700"
                            : "bg-blue-50 text-blue-700"
                        }`}
                      >
                        {account.platform === "instagram"
                          ? "Instagram"
                          : "Facebook"}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-base text-slate-700">
                      {account.client_name || "—"}
                    </td>

                    <td className="px-6 py-4 text-base text-slate-700">
                      {account.manager_name || "—"}
                    </td>

                    <td className="px-6 py-4 text-base text-slate-600">
                      {formatDate(account.created_at)}
                    </td>

                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Connected
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryCard({
  title,
  value,
  description,
}: {
  title: string;
  value: number;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-base font-medium text-slate-500">{title}</p>
      <p className="mt-3 text-4xl font-bold text-slate-800">{value}</p>
      <p className="mt-2 text-sm text-slate-400">{description}</p>
    </div>
  );
}