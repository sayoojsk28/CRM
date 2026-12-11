
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
  getWorkspaces,
  getCampaigns,
  type Workspace,
  type Campaign,
} from "@/services/userService";

type CampaignWithWorkspace = Campaign & {
  workspaceName: string;
};

export default function CampaignsPage() {
  const navigate = useNavigate();

  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignWithWorkspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const workspaceData = await getWorkspaces();
      setWorkspaces(workspaceData);

      const results = await Promise.all(
        workspaceData.map(async (workspace) => {
          const data = await getCampaigns(workspace.id);

          return data.map((campaign) => ({
            ...campaign,
            workspaceName: workspace.name,
          }));
        })
      );

      setCampaigns(results.flat());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load campaigns."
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
        campaign.workspaceName.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All" || campaign.status === statusFilter;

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
      default:
        return "bg-slate-100 text-slate-600";
    }
  }

  return (
    <div className="min-h-screen space-y-8 bg-[#f8f9fc] p-1">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-base font-bold uppercase tracking-[0.2em] text-violet-600">
            Administration
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Campaigns
          </h1>
          <p className="mt-2 text-lg text-slate-500">
            Monitor campaigns across all agency workspaces.
          </p>
        </div>

        <button
          onClick={loadData}
          className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-lg font-semibold text-slate-600 shadow-sm transition hover:border-violet-300 hover:text-violet-600"
        >
          Refresh
        </button>
      </section>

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

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              All Campaigns
            </h2>
            <p className="mt-1 text-lg text-slate-500">
              Campaigns from every agency workspace.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              placeholder="Search campaigns or clients..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-lg outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/10"
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-lg outline-none focus:border-violet-500"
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
          <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-lg text-red-600">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center text-lg text-slate-500">
            Loading campaigns...
          </div>
        ) : filteredCampaigns.length === 0 ? (
          <div className="p-12 text-center text-lg text-slate-500">
            No campaigns found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-slate-50 text-base uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">Campaign</th>
                  <th className="px-6 py-4 font-semibold">Workspace</th>
                  <th className="px-6 py-4 font-semibold">Objective</th>
                  <th className="px-6 py-4 font-semibold">Duration</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 text-right font-semibold">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredCampaigns.map((campaign) => (
                  <tr
                    key={`${campaign.client}-${campaign.id}`}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-6 py-5">
                      <p className="font-semibold text-slate-900">
                        {campaign.name}
                      </p>
                      <p className="mt-1 text-base text-slate-400">
                        Campaign #{campaign.id}
                      </p>
                    </td>

                    <td className="px-6 py-5 text-slate-700">
                      {campaign.workspaceName}
                    </td>

                    <td className="max-w-[220px] px-6 py-5 text-slate-600">
                      {campaign.objective || "—"}
                    </td>

                    <td className="px-6 py-5 text-base text-slate-600">
                      <p>{campaign.start_date}</p>
                      <p className="mt-1 text-slate-400">
                        to {campaign.end_date}
                      </p>
                    </td>

                    <td className="px-6 py-5">
                      <span
                        className={`rounded-full px-3 py-1.5 text-base font-semibold ${statusStyle(
                          campaign.status
                        )}`}
                      >
                        {campaign.status.charAt(0).toUpperCase() +
                          campaign.status.slice(1)}
                      </span>
                    </td>

                    <td className="px-6 py-5 text-right">
                      <button
                        onClick={() =>
                          navigate(
                            `/admin/campaigns/${campaign.id}`,
                            { state: { clientId: campaign.client } }
                          )
                        }
                        className="rounded-lg border border-slate-200 px-3 py-2 text-base font-semibold text-slate-600 transition hover:border-violet-300 hover:text-violet-600"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-slate-100 px-6 py-4 text-base text-slate-400">
          Showing {filteredCampaigns.length} of {campaigns.length} campaigns
        </div>
      </section>

      <p className="text-sm text-slate-400">
        Workspaces: {workspaces.length}
      </p>
    </div>
  );
}
