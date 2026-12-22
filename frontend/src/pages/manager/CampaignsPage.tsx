
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
  getMyWorkspaces,
  getCampaigns,
  createCampaign,
  type ClientWorkspace,
  type Campaign,
  type CampaignPayload,
} from "@/services/userService";

const initialForm: CampaignPayload = {
  name: "",
  description: "",
  objective: "",
  start_date: "",
  end_date: "",
  status: "draft",
};

export default function CampaignsPage() {
  const navigate = useNavigate();

  const [workspaces, setWorkspaces] = useState<ClientWorkspace[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<number | "">("");
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  const [loadingWorkspaces, setLoadingWorkspaces] = useState(true);
  const [loadingCampaigns, setLoadingCampaigns] = useState(false);
  const [creating, setCreating] = useState(false);

  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<CampaignPayload>(initialForm);

  useEffect(() => {
    async function loadWorkspaces() {
      try {
        setLoadingWorkspaces(true);
        setError("");

        const data = await getMyWorkspaces();
        setWorkspaces(data);

        const activeWorkspace = data.find((workspace) => workspace.is_active);
        if (activeWorkspace) {
          setSelectedClientId(activeWorkspace.id);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load workspaces."
        );
      } finally {
        setLoadingWorkspaces(false);
      }
    }

    loadWorkspaces();
  }, []);

  useEffect(() => {
    if (!selectedClientId) {
      setCampaigns([]);
      return;
    }

    async function loadCampaigns() {
      try {
        setLoadingCampaigns(true);
        setError("");

        const data = await getCampaigns(Number(selectedClientId));
        setCampaigns(data);
      } catch (err) {
        setCampaigns([]);
        setError(
          err instanceof Error ? err.message : "Unable to load campaigns."
        );
      } finally {
        setLoadingCampaigns(false);
      }
    }

    loadCampaigns();
  }, [selectedClientId]);

  const filteredCampaigns = useMemo(() => {
    const query = search.toLowerCase();

    return campaigns.filter(
      (campaign) =>
        campaign.name.toLowerCase().includes(query) ||
        campaign.objective.toLowerCase().includes(query)
    );
  }, [campaigns, search]);

  const handleCreateCampaign = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!selectedClientId) return;

    try {
      setCreating(true);
      setError("");

      const created = await createCampaign(
        Number(selectedClientId),
        form
      );

      setCampaigns((previous) => [created, ...previous]);
      setForm(initialForm);
      setShowForm(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create campaign."
      );
    } finally {
      setCreating(false);
    }
  };

  const updateForm = (
    field: keyof CampaignPayload,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const statusStyles: Record<string, string> = {
    draft: "bg-slate-100 text-slate-700",
    planned: "bg-blue-50 text-blue-700",
    active: "bg-emerald-50 text-emerald-700",
    completed: "bg-violet-50 text-violet-700",
    cancelled: "bg-red-50 text-red-700",
  };

  const activeCount = campaigns.filter(
    (campaign) => campaign.status === "active"
  ).length;

  const completedCount = campaigns.filter(
    (campaign) => campaign.status === "completed"
  ).length;

  const selectedWorkspace = workspaces.find(
    (workspace) => workspace.id === Number(selectedClientId)
  );

  return (
    <div className="min-h-screen space-y-8 bg-[#f8f9fc] p-1">
      {/* Header */}
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-base font-bold uppercase tracking-[0.2em] text-violet-600">
            Manager Workspace
          </p>

          <h1 className="mt-2 text-4xl font-bold text-slate-900">
            Campaigns
          </h1>

          <p className="mt-2 text-lg text-slate-500">
            Create and manage campaigns for your client workspaces.
          </p>
        </div>

        <button
          onClick={() => setShowForm((previous) => !previous)}
          disabled={!selectedClientId}
          className="rounded-xl bg-violet-600 px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {showForm ? "Close Form" : "+ Create Campaign"}
        </button>
      </section>

      {/* Workspace Selection */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <label className="block text-base font-semibold text-slate-700">
          Select Client Workspace
        </label>

        {loadingWorkspaces ? (
          <p className="mt-3 text-base text-slate-500">
            Loading workspaces...
          </p>
        ) : workspaces.length === 0 ? (
          <p className="mt-3 text-base text-slate-500">
            No workspaces have been assigned to you.
          </p>
        ) : (
          <select
            value={selectedClientId}
            onChange={(event) =>
              setSelectedClientId(
                event.target.value ? Number(event.target.value) : ""
              )
            }
            className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base outline-none focus:border-violet-500 sm:max-w-md"
          >
            <option value="">Choose a workspace</option>
            {workspaces.map((workspace) => (
              <option
                key={workspace.id}
                value={workspace.id}
                disabled={!workspace.is_active}
              >
                {workspace.name}
                {!workspace.is_active ? " (Inactive)" : ""}
              </option>
            ))}
          </select>
        )}

        {selectedWorkspace && (
          <p className="mt-3 text-base text-slate-500">
            Selected workspace:{" "}
            <span className="font-semibold text-slate-800">
              {selectedWorkspace.name}
            </span>
          </p>
        )}
      </section>

      {/* Summary */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            label: "Total Campaigns",
            value: campaigns.length,
            color: "text-slate-900",
          },
          {
            label: "Active Campaigns",
            value: activeCount,
            color: "text-emerald-600",
          },
          {
            label: "Completed Campaigns",
            value: completedCount,
            color: "text-violet-600",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <p className="text-lg font-medium text-slate-500">
              {item.label}
            </p>
            <p className={`mt-3 text-4xl font-bold ${item.color}`}>
              {item.value}
            </p>
          </div>
        ))}
      </section>

      {/* Create Campaign Form */}
      {showForm && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-2xl font-bold text-slate-900">
            Create New Campaign
          </h2>

          <form onSubmit={handleCreateCampaign} className="mt-6 space-y-5">
            <div>
              <label className="mb-2 block text-base font-semibold text-slate-700">
                Campaign Name
              </label>
              <input
                required
                type="text"
                value={form.name}
                onChange={(event) => updateForm("name", event.target.value)}
                placeholder="Enter campaign name"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-base font-semibold text-slate-700">
                Description
              </label>
              <textarea
                value={form.description}
                onChange={(event) =>
                  updateForm("description", event.target.value)
                }
                rows={3}
                placeholder="Describe the campaign"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-base font-semibold text-slate-700">
                Campaign Objective
              </label>
              <textarea
                value={form.objective}
                onChange={(event) =>
                  updateForm("objective", event.target.value)
                }
                rows={3}
                placeholder="What is the objective of this campaign?"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-violet-500"
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-base font-semibold text-slate-700">
                  Start Date
                </label>
                <input
                  required
                  type="date"
                  value={form.start_date}
                  onChange={(event) =>
                    updateForm("start_date", event.target.value)
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-base font-semibold text-slate-700">
                  End Date
                </label>
                <input
                  required
                  type="date"
                  min={form.start_date || undefined}
                  value={form.end_date}
                  onChange={(event) =>
                    updateForm("end_date", event.target.value)
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-base font-semibold text-slate-700">
                Status
              </label>
              <select
                value={form.status}
                onChange={(event) => updateForm("status", event.target.value)}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-violet-500 sm:max-w-md"
              >
                <option value="draft">Draft</option>
                <option value="planned">Planned</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={creating}
                className="rounded-xl bg-violet-600 px-6 py-3 text-base font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
              >
                {creating ? "Creating..." : "Create Campaign"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setForm(initialForm);
                }}
                className="rounded-xl border border-slate-200 px-6 py-3 text-base font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Campaign List */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Campaign List
            </h2>
            <p className="mt-1 text-base text-slate-500">
              Campaigns belonging to the selected workspace.
            </p>
          </div>

          <input
            type="text"
            placeholder="Search campaigns..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base outline-none focus:border-violet-500 sm:w-72"
          />
        </div>

        {error && (
          <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-base text-red-600">
            {error}
          </div>
        )}

        {loadingCampaigns ? (
          <div className="p-12 text-center text-base text-slate-500">
            Loading campaigns...
          </div>
        ) : !selectedClientId ? (
          <div className="p-12 text-center text-base text-slate-500">
            Select a workspace to view its campaigns.
          </div>
        ) : filteredCampaigns.length === 0 ? (
          <div className="p-12 text-center text-base text-slate-500">
            {campaigns.length === 0
              ? "No campaigns found for this workspace."
              : "No matching campaigns found."}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 p-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredCampaigns.map((campaign) => (
              <button
                key={campaign.id}
                type="button"
                onClick={() =>
                  navigate(`/manager/campaigns/${campaign.id}`, {
                    state: { clientId: selectedClientId },
                  })
                }
                className="rounded-2xl border border-slate-200 p-6 text-left transition hover:-translate-y-1 hover:border-violet-300 hover:shadow-lg"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-violet-50 text-2xl font-bold text-violet-600">
                    {campaign.name.charAt(0).toUpperCase()}
                  </div>

                  <span
                    className={`rounded-full px-3 py-2 text-sm font-semibold ${
                      statusStyles[campaign.status] ||
                      "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {campaign.status.replace("_", " ")}
                  </span>
                </div>

                <h3 className="mt-5 text-2xl font-bold text-slate-900">
                  {campaign.name}
                </h3>

                <p className="mt-2 line-clamp-2 text-base text-slate-500">
                  {campaign.objective || campaign.description || "No description provided."}
                </p>

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-base text-slate-500">
                  <p>
                    Start:{" "}
                    <span className="font-semibold text-slate-700">
                      {campaign.start_date}
                    </span>
                  </p>
                  <p>
                    End:{" "}
                    <span className="font-semibold text-slate-700">
                      {campaign.end_date}
                    </span>
                  </p>
                </div>

                <div className="mt-4 text-base font-semibold text-violet-600">
                  View Campaign →
                </div>
              </button>
            ))}
          </div>
        )}

        <div className="border-t border-slate-100 px-6 py-4 text-base text-slate-500">
          Showing {filteredCampaigns.length} of {campaigns.length} campaigns
        </div>
      </section>
    </div>
  );
}
