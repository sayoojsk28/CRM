
import { useEffect, useMemo, useState } from "react";
import {
  getUsers,
  getWorkspaces,
  getCampaigns,
  getAdminPosts,
  type ManagedUser,
  type Workspace,
  type Campaign,
  type Post,
} from "@/services/userService";

type DateRange = "all" | "7" | "30" | "90";

export default function ReportsAnalytics() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [dateRange, setDateRange] = useState<DateRange>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      setLoading(true);
      setError("");

      const [userData, workspaceData] = await Promise.all([
        getUsers(),
        getWorkspaces(),
      ]);

      const [campaignResults, postResults] = await Promise.all([
        Promise.all(
          workspaceData.map((workspace) => getCampaigns(workspace.id))
        ),
        Promise.all(
          workspaceData.map((workspace) => getAdminPosts(workspace.id))
        ),
      ]);

      setUsers(userData);
      setWorkspaces(workspaceData);

      setCampaigns(
        campaignResults.flat().filter(
          (campaign, index, array) =>
            array.findIndex((item) => item.id === campaign.id) === index
        )
      );

      setPosts(
        postResults.flat().filter(
          (post, index, array) =>
            array.findIndex((item) => item.id === post.id) === index
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load analytics data."
      );
    } finally {
      setLoading(false);
    }
  };

  const filteredData = useMemo(() => {
    if (dateRange === "all") {
      return { campaigns, posts };
    }

    const days = Number(dateRange);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);

    return {
      campaigns: campaigns.filter(
        (item) => new Date(item.created_at) >= cutoff
      ),
      posts: posts.filter(
        (item) => new Date(item.created_at) >= cutoff
      ),
    };
  }, [campaigns, posts, dateRange]);

  const reportCampaigns = filteredData.campaigns;
  const reportPosts = filteredData.posts;

  const managerCount = users.filter(
    (user) => user.role === "Manager"
  ).length;

  const campaignStatuses = [
    { label: "Active", value: "active", color: "bg-emerald-500" },
    { label: "Planned", value: "planned", color: "bg-blue-500" },
    { label: "Draft", value: "draft", color: "bg-slate-400" },
    { label: "Completed", value: "completed", color: "bg-violet-500" },
    { label: "Cancelled", value: "cancelled", color: "bg-rose-500" },
  ];

  const postStatuses = [
    { label: "Approved", value: "approved", color: "bg-emerald-500" },
    { label: "Pending Approval", value: "pending_approval", color: "bg-amber-500" },
    { label: "Draft", value: "draft", color: "bg-slate-400" },
    { label: "Declined", value: "declined", color: "bg-rose-500" },
  ];

  const instagramPosts = reportPosts.filter((post) =>
    post.platforms?.includes("instagram")
  ).length;

  const facebookPosts = reportPosts.filter((post) =>
    post.platforms?.includes("facebook")
  ).length;

  const monthlyData = useMemo(() => {
    const months = [];

    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setDate(1);
      date.setMonth(date.getMonth() - i);

      const year = date.getFullYear();
      const month = date.getMonth();

      const count = campaigns.filter((campaign) => {
        const created = new Date(campaign.created_at);
        return (
          created.getFullYear() === year &&
          created.getMonth() === month
        );
      }).length;

      months.push({
        label: date.toLocaleDateString("en-US", { month: "short" }),
        count,
      });
    }

    return months;
  }, [campaigns]);

  const maxMonthly = Math.max(
    ...monthlyData.map((item) => item.count),
    1
  );

  const clientReports = workspaces.map((workspace) => {
    const clientCampaigns = reportCampaigns.filter(
      (campaign) => campaign.client === workspace.id
    );

    const clientPosts = reportPosts.filter(
      (post) => post.client === workspace.id
    );

    return {
      id: workspace.id,
      name: workspace.name,
      campaigns: clientCampaigns.length,
      posts: clientPosts.length,
      active: clientCampaigns.filter(
        (campaign) => campaign.status === "active"
      ).length,
    };
  });

  const getStatusCount = (
    items: { status: string }[],
    status: string
  ) => items.filter((item) => item.status === status).length;

  const totalCampaigns = reportCampaigns.length;
  const totalPosts = reportPosts.length;

  const campaignSuccessRate =
    totalCampaigns > 0
      ? Math.round(
          (getStatusCount(reportCampaigns, "completed") /
            totalCampaigns) *
            100
        )
      : 0;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-sky-100 border-t-sky-600" />
          <p className="mt-4 text-base text-slate-500">
            Loading agency analytics...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-7 bg-[#f8f9fc] p-1">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-600">
            Administration
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-800">
            Reports & Analytics
          </h1>
          <p className="mt-1 text-base text-slate-500">
            Agency-wide performance and business insights.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={dateRange}
            onChange={(e) =>
              setDateRange(e.target.value as DateRange)
            }
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-base text-slate-700 outline-none focus:border-sky-400"
          >
            <option value="all">All Time</option>
            <option value="7">Last 7 Days</option>
            <option value="30">Last 30 Days</option>
            <option value="90">Last 90 Days</option>
          </select>

          <button
            onClick={loadReports}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-base font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-base text-red-600">
          {error}
          <button
            onClick={loadReports}
            className="ml-2 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Total Clients"
          value={workspaces.length}
          subtitle="Registered workspaces"
          icon="building-2"
          color="sky"
        />
        <MetricCard
          title="Team Members"
          value={managerCount}
          subtitle="Active and inactive managers"
          icon="users"
          color="violet"
        />
        <MetricCard
          title="Total Campaigns"
          value={totalCampaigns}
          subtitle="Based on selected period"
          icon="megaphone"
          color="emerald"
        />
        <MetricCard
          title="Total Posts"
          value={totalPosts}
          subtitle="Based on selected period"
          icon="file-text"
          color="amber"
        />
      </div>

      {/* Campaign Analytics */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-slate-800">
              Campaign Overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Distribution by campaign status
            </p>
          </div>

          <div className="space-y-5">
            {campaignStatuses.map((item) => {
              const count = getStatusCount(
                reportCampaigns,
                item.value
              );
              const percentage =
                totalCampaigns > 0
                  ? (count / totalCampaigns) * 100
                  : 0;

              return (
                <div key={item.value}>
                  <div className="mb-2 flex justify-between text-base">
                    <span className="font-medium text-slate-600">
                      {item.label}
                    </span>
                    <span className="font-semibold text-slate-800">
                      {count}
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-7 border-t border-slate-100 pt-5">
            <p className="text-sm text-slate-500">
              Completed campaign ratio
            </p>
            <p className="mt-1 text-3xl font-bold text-slate-800">
              {campaignSuccessRate}%
            </p>
          </div>
        </section>

        {/* Monthly Trend */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-slate-800">
              Monthly Campaign Trend
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Campaigns created over the last six months
            </p>
          </div>

          <div className="flex h-56 items-end justify-around gap-3 border-b border-slate-100 pb-2">
            {monthlyData.map((item) => (
              <div
                key={item.label}
                className="flex h-full flex-1 flex-col items-center justify-end gap-2"
              >
                <span className="text-sm font-semibold text-slate-600">
                  {item.count}
                </span>
                <div
                  className="w-full max-w-12 rounded-t-lg bg-sky-500 transition-all"
                  style={{
                    height: `${Math.max(
                      (item.count / maxMonthly) * 75,
                      item.count > 0 ? 5 : 0
                    )}%`,
                  }}
                />
                <span className="text-sm text-slate-500">
                  {item.label}
                </span>
              </div>
            ))}
          </div>

          <p className="mt-5 text-sm text-slate-400">
            Based on campaign creation dates.
          </p>
        </section>
      </div>

      {/* Content Analytics and Platform */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800">
            Content Status
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Current post distribution
          </p>

          <div className="mt-6 grid grid-cols-2 gap-4">
            {postStatuses.map((item) => (
              <div
                key={item.value}
                className="rounded-xl border border-slate-100 p-4"
              >
                <div className={`mb-3 h-2 w-8 rounded-full ${item.color}`} />
                <p className="text-3xl font-bold text-slate-800">
                  {getStatusCount(reportPosts, item.value)}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800">
            Platform Overview
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Posts assigned to each social platform
          </p>

          <div className="mt-7 space-y-7">
            <PlatformBar
              name="Instagram"
              count={instagramPosts}
              total={instagramPosts + facebookPosts}
              color="bg-pink-500"
            />
            <PlatformBar
              name="Facebook"
              count={facebookPosts}
              total={instagramPosts + facebookPosts}
              color="bg-blue-500"
            />
          </div>

          <p className="mt-7 text-sm text-slate-400">
            A post assigned to both platforms is counted in both.
          </p>
        </section>
      </div>

      {/* Client-wise Reports */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-6">
          <h2 className="text-lg font-semibold text-slate-800">
            Client-wise Performance
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Campaign and content activity by workspace
          </p>
        </div>

        {clientReports.length === 0 ? (
          <div className="p-10 text-center text-base text-slate-500">
            No client workspaces available.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-base">
              <thead className="bg-slate-50">
                <tr className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-6 py-4">Client</th>
                  <th className="px-6 py-4">Campaigns</th>
                  <th className="px-6 py-4">Active</th>
                  <th className="px-6 py-4">Posts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clientReports.map((client) => (
                  <tr
                    key={client.id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-6 py-4 font-medium text-slate-800">
                      {client.name}
                    </td>
                    <td className="px-6 py-4 text-base text-slate-600">
                      {client.campaigns}
                    </td>
                    <td className="px-6 py-4">
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
                        {client.active}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-base text-slate-600">
                      {client.posts}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="pb-4 text-center text-sm text-slate-400">
        Reports are generated from available CRM records.
      </p>
    </div>
  );
}

function MetricCard({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: number;
  subtitle: string;
  icon: string;
  color: "sky" | "violet" | "emerald" | "amber";
}) {
  const styles = {
    sky: "bg-sky-50 text-sky-600",
    violet: "bg-violet-50 text-violet-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-base font-medium text-slate-500">{title}</p>
        <div className={`rounded-xl p-3 ${styles[color]}`}>
          <span className="text-sm font-bold uppercase">{icon.slice(0, 2)}</span>
        </div>
      </div>
      <p className="mt-4 text-4xl font-bold text-slate-800">{value}</p>
      <p className="mt-2 text-sm text-slate-400">{subtitle}</p>
    </div>
  );
}

function PlatformBar({
  name,
  count,
  total,
  color,
}: {
  name: string;
  count: number;
  total: number;
  color: string;
}) {
  const percentage =
    total > 0 ? Math.round((count / total) * 100) : 0;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-base font-medium text-slate-700">
          {name}
        </span>
        <span className="text-base font-semibold text-slate-700">
          {count} posts
        </span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <p className="mt-1 text-sm text-slate-400">
        {percentage}%
      </p>
    </div>
  );
}
