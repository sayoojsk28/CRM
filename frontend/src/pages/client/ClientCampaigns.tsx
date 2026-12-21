
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
  getMyWorkspaces,
  getCampaigns,
  type ClientWorkspace,
  type Campaign,
} from "@/services/userService";

export default function ClientCampaigns() {
  const navigate = useNavigate();

  const [workspaces, setWorkspaces] = useState<ClientWorkspace[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const workspaceData = await getMyWorkspaces();
      setWorkspaces(workspaceData);

      if (workspaceData.length === 0) {
        setCampaigns([]);
        return;
      }

      const results = await Promise.all(
        workspaceData.map((workspace) =>
          getCampaigns(workspace.id)
        )
      );

      setCampaigns(results.flat());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load campaigns."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredCampaigns = useMemo(() => {
    const query = search.toLowerCase();

    return campaigns.filter((campaign) => {
      const matchesSearch =
        campaign.name.toLowerCase().includes(query) ||
        campaign.objective.toLowerCase().includes(query) ||
        campaign.description.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All" ||
        campaign.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [campaigns, search, statusFilter]);

  const activeCount = campaigns.filter(
    (campaign) => campaign.status === "active"
  ).length;

  const plannedCount = campaigns.filter(
    (campaign) => campaign.status === "planned"
  ).length;

  const completedCount = campaigns.filter(
    (campaign) => campaign.status === "completed"
  ).length;

  function statusStyle(status: string) {
    switch (status) {
      case "active":
        return "bg-emerald-50 text-emerald-700";
      case "planned":
        return "bg-blue-50 text-blue-700";
      case "completed":
        return "bg-violet-50 text-violet-700";
      case "cancelled":
        return "bg-red-50 text-red-600";
      case "draft":
        return "bg-slate-100 text-slate-600";
      default:
        return "bg-slate-100 text-slate-600";
    }
  }

  function viewPosts(campaign: Campaign) {
    navigate(`/client/campaigns/${campaign.id}/posts`, {
      state: {
        clientId: campaign.client,
        campaignName: campaign.name,
      },
    });
  }

  return (
    <div className="min-h-screen space-y-8 bg-[#f8f9fc] p-1">

      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-base font-bold uppercase tracking-[0.2em] text-violet-600">
            Client Portal
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Campaigns
          </h1>

          <p className="mt-2 text-lg text-slate-500">
            View your campaigns and track their progress.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-lg font-semibold text-slate-600 shadow-sm transition hover:border-violet-300 hover:text-violet-600 disabled:opacity-50"
        >
          Refresh
        </button>
      </section>

      {/* Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total Campaigns",
            value: campaigns.length,
            color: "text-slate-900",
          },
          {
            label: "Active",
            value: activeCount,
            color: "text-emerald-600",
          },
          {
            label: "Planned",
            value: plannedCount,
            color: "text-blue-600",
          },
          {
            label: "Completed",
            value: completedCount,
            color: "text-violet-600",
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

      {/* Campaign Filters */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Your Campaigns
            </h2>

            <p className="mt-1 text-base text-slate-500">
              Explore campaigns created for your workspace.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              placeholder="Search campaigns..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-base outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/10"
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-base outline-none focus:border-violet-500"
            >
              <option value="All">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="planned">Planned</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-base text-red-600">
            {error}
          </div>
        )}

        {/* Campaign Cards */}
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-lg text-slate-500">
            Loading campaigns...
          </div>
        ) : filteredCampaigns.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <h3 className="text-lg font-semibold text-slate-700">
              No campaigns found
            </h3>

            <p className="mt-2 text-base text-slate-500">
              No campaigns match your current search or filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
            {filteredCampaigns.map((campaign) => (
              <div
                key={campaign.id}
                className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-wider text-violet-600">
                      Campaign #{campaign.id}
                    </p>

                    <h3 className="mt-2 text-xl font-bold text-slate-900">
                      {campaign.name}
                    </h3>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ${statusStyle(
                      campaign.status
                    )}`}
                  >
                    {campaign.status.charAt(0).toUpperCase() +
                      campaign.status.slice(1)}
                  </span>
                </div>

                <div className="mt-5">
                  <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                    Objective
                  </p>

                  <p className="mt-2 text-base leading-relaxed text-slate-600">
                    {campaign.objective || "No objective specified."}
                  </p>
                </div>

                <div className="mt-5">
                  <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                    Description
                  </p>

                  <p className="mt-2 line-clamp-3 text-base leading-relaxed text-slate-600">
                    {campaign.description || "No description available."}
                  </p>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Start Date
                    </p>

                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {campaign.start_date || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      End Date
                    </p>

                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {campaign.end_date || "—"}
                    </p>
                  </div>
                </div>

                <div className="mt-auto pt-6">
                  <button
                    onClick={() => viewPosts(campaign)}
                    className="w-full rounded-xl bg-violet-600 px-5 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-violet-700"
                  >
                    View Posts
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <p className="text-sm text-slate-400">
        Showing {filteredCampaigns.length} of {campaigns.length} campaigns
        {" · "}
        Workspaces: {workspaces.length}
      </p>
    </div>
  );
}
