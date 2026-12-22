
import { useEffect, useMemo, useState } from "react";
import {
  getMyWorkspaces,
  getContentPlans,
  createContentPlan,
  updateContentPlan,
  deleteContentPlan,
  type ClientWorkspace,
  type ContentPlan,
  type ContentPlanPayload,
} from "@/services/userService";

const initialForm: ContentPlanPayload = {
  title: "",
  brief: "",
  content: "",
  hashtags: "",
  campaign: null,
  platforms: ["instagram"],
  planned_date: "",
  status: "idea",
};

export default function ContentPlanningPage() {
  const [workspaces, setWorkspaces] = useState<ClientWorkspace[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<number | "">("");
  const [plans, setPlans] = useState<ContentPlan[]>([]);

  const [loadingWorkspaces, setLoadingWorkspaces] = useState(true);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<number | null>(null);
  const [deletingPlanId, setDeletingPlanId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ContentPlanPayload>(initialForm);
  const [mediaFile, setMediaFile] = useState<File | null>(null);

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
      setPlans([]);
      return;
    }

    async function loadPlans() {
      try {
        setLoadingPlans(true);
        setError("");

        const data = await getContentPlans(Number(selectedClientId));
        setPlans(data);
      } catch (err) {
        setPlans([]);
        setError(
          err instanceof Error ? err.message : "Unable to load content plans."
        );
      } finally {
        setLoadingPlans(false);
      }
    }

    loadPlans();
  }, [selectedClientId]);

  const filteredPlans = useMemo(() => {
    const query = search.toLowerCase();

    return plans.filter(
      (plan) =>
        plan.title.toLowerCase().includes(query) ||
        plan.brief.toLowerCase().includes(query) ||
        plan.content.toLowerCase().includes(query)
    );
  }, [plans, search]);

  const handleSavePlan = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!selectedClientId) return;

    try {
      setCreating(true);
      setError("");

      if (editingPlanId !== null) {
        const payload: Partial<ContentPlanPayload> = {
          ...form,
        };

        // Preserve existing media unless a new file is selected.
        if (mediaFile) {
          payload.media = mediaFile;
        } else {
          delete payload.media;
        }

        const updated = await updateContentPlan(
          Number(selectedClientId),
          editingPlanId,
          payload
        );

        setPlans((previous) =>
          previous.map((plan) =>
            plan.id === editingPlanId ? updated : plan
          )
        );
      } else {
        const payload: ContentPlanPayload = {
          ...form,
          media: mediaFile,
        };

        const created = await createContentPlan(
          Number(selectedClientId),
          payload
        );

        setPlans((previous) => [created, ...previous]);
      }

      setForm(initialForm);
      setMediaFile(null);
      setEditingPlanId(null);
      setShowForm(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save content plan."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleEditPlan = (plan: ContentPlan) => {
    setEditingPlanId(plan.id);

    setForm({
      title: plan.title,
      brief: plan.brief,
      content: plan.content,
      hashtags: plan.hashtags,
      campaign: plan.campaign,
      platforms: plan.platforms,
      planned_date: plan.planned_date || "",
      status: plan.status,
    });

    setMediaFile(null);
    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleDeletePlan = async (plan: ContentPlan) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${plan.title}"? This action cannot be undone.`
    );

    if (!confirmed || !selectedClientId) return;

    try {
      setDeletingPlanId(plan.id);
      setError("");

      await deleteContentPlan(Number(selectedClientId), plan.id);

      setPlans((previous) =>
        previous.filter((item) => item.id !== plan.id)
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete content plan."
      );
    } finally {
      setDeletingPlanId(null);
    }
  };

  const updateForm = (
    field: keyof ContentPlanPayload,
    value: string | number | null | File | ("instagram" | "facebook")[]
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const togglePlatform = (platform: "instagram" | "facebook") => {
    setForm((previous) => {
      const selected = previous.platforms ?? [];

      return {
        ...previous,
        platforms: selected.includes(platform)
          ? selected.filter((item) => item !== platform)
          : [...selected, platform],
      };
    });
  };

  const statusStyles: Record<string, string> = {
    idea: "bg-slate-100 text-slate-700",
    planned: "bg-blue-50 text-blue-700",
    in_progress: "bg-amber-50 text-amber-700",
    ready: "bg-emerald-50 text-emerald-700",
  };

  const ideaCount = plans.filter((plan) => plan.status === "idea").length;
  const plannedCount = plans.filter((plan) => plan.status === "planned").length;
  const readyCount = plans.filter((plan) => plan.status === "ready").length;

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
            Content Planning
          </h1>

          <p className="mt-2 text-lg text-slate-500">
            Plan, organize and prepare social media content for your clients.
          </p>
        </div>

        <button
          onClick={() => {
            if (showForm) {
              setShowForm(false);
              setForm(initialForm);
              setMediaFile(null);
              setEditingPlanId(null);
            } else {
              setForm(initialForm);
              setMediaFile(null);
              setEditingPlanId(null);
              setShowForm(true);
            }
          }}
          disabled={!selectedClientId}
          className="rounded-xl bg-violet-600 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {showForm ? "Close Form" : "+ Create Content Plan"}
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
            className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-base outline-none focus:border-violet-500 sm:max-w-md"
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
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        {[
          { label: "Total Plans", value: plans.length, color: "text-slate-900" },
          { label: "Ideas", value: ideaCount, color: "text-slate-600" },
          { label: "Planned", value: plannedCount, color: "text-blue-600" },
          { label: "Ready", value: readyCount, color: "text-emerald-600" },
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

      {/* Create / Edit Content Plan Form */}
      {showForm && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-2xl font-bold text-slate-900">
            {editingPlanId !== null
              ? "Edit Content Plan"
              : "Create New Content Plan"}
          </h2>

          <form onSubmit={handleSavePlan} className="mt-6 space-y-5">
            <div>
              <label className="mb-2 block text-base font-semibold text-slate-700">
                Content Title
              </label>
              <input
                required
                type="text"
                value={form.title}
                onChange={(event) => updateForm("title", event.target.value)}
                placeholder="Enter content title"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-base font-semibold text-slate-700">
                Content Brief / Idea
              </label>
              <textarea
                value={form.brief}
                onChange={(event) => updateForm("brief", event.target.value)}
                rows={3}
                placeholder="Describe the content idea..."
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-base font-semibold text-slate-700">
                Caption / Content
              </label>
              <textarea
                value={form.content}
                onChange={(event) => updateForm("content", event.target.value)}
                rows={4}
                placeholder="Write the social media caption..."
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-base font-semibold text-slate-700">
                Hashtags
              </label>
              <input
                type="text"
                value={form.hashtags}
                onChange={(event) => updateForm("hashtags", event.target.value)}
                placeholder="#Brand #Campaign"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-violet-500"
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-base font-semibold text-slate-700">
                  Planned Date
                </label>
                <input
                  type="date"
                  value={form.planned_date ?? ""}
                  onChange={(event) =>
                    updateForm("planned_date", event.target.value || null)
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-base font-semibold text-slate-700">
                  Link Campaign (Optional)
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.campaign ?? ""}
                  onChange={(event) =>
                    updateForm(
                      "campaign",
                      event.target.value ? Number(event.target.value) : null
                    )
                  }
                  placeholder="Enter campaign ID (optional)"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-3 block text-base font-semibold text-slate-700">
                Platforms
              </label>

              <div className="flex flex-wrap gap-5">
                {(["instagram", "facebook"] as const).map((platform) => (
                  <label
                    key={platform}
                    className="flex cursor-pointer items-center gap-2 text-base font-medium capitalize text-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={(form.platforms ?? []).includes(platform)}
                      onChange={() => togglePlatform(platform)}
                      className="h-5 w-5 accent-violet-600"
                    />
                    {platform}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-base font-semibold text-slate-700">
                Upload Media (Optional)
              </label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.mp4,.mov"
                onChange={(event) =>
                  setMediaFile(event.target.files?.[0] ?? null)
                }
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base"
              />
              {mediaFile && (
                <p className="mt-2 text-base text-slate-500">
                  Selected: {mediaFile.name}
                </p>
              )}
              {editingPlanId !== null && !mediaFile && (
                <p className="mt-2 text-sm text-slate-400">
                  Existing media will be retained unless you upload a new file.
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-base font-semibold text-slate-700">
                Status
              </label>
              <select
                value={form.status}
                onChange={(event) =>
                  updateForm(
                    "status",
                    event.target.value as ContentPlanPayload["status"]
                  )
                }
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-violet-500 sm:max-w-md"
              >
                <option value="idea">Idea</option>
                <option value="planned">Planned</option>
                <option value="in_progress">In Progress</option>
                <option value="ready">Ready</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={creating || (form.platforms ?? []).length === 0}
                className="rounded-xl bg-violet-600 px-7 py-3.5 text-base font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
              >
                {creating
                  ? "Saving..."
                  : editingPlanId !== null
                    ? "Update Content Plan"
                    : "Create Content Plan"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setForm(initialForm);
                  setMediaFile(null);
                  setEditingPlanId(null);
                }}
                className="rounded-xl border border-slate-200 px-7 py-3.5 text-base font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Content Plan List */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Content Plans
            </h2>
            <p className="mt-1 text-base text-slate-500">
              Planned content belonging to the selected workspace.
            </p>
          </div>

          <input
            type="text"
            placeholder="Search content plans..."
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

        {loadingPlans ? (
          <div className="p-12 text-center text-base text-slate-500">
            Loading content plans...
          </div>
        ) : !selectedClientId ? (
          <div className="p-12 text-center text-base text-slate-500">
            Select a workspace to view its content plans.
          </div>
        ) : filteredPlans.length === 0 ? (
          <div className="p-12 text-center text-base text-slate-500">
            {plans.length === 0
              ? "No content plans found for this workspace."
              : "No matching content plans found."}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredPlans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-2xl border border-slate-200 p-5 transition hover:border-violet-300 hover:shadow-lg"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-50 text-2xl font-bold text-violet-600">
                    {plan.title.charAt(0).toUpperCase()}
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-sm font-semibold ${
                      statusStyles[plan.status] ||
                      "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {plan.status.replace("_", " ")}
                  </span>
                </div>

                <h3 className="mt-5 text-2xl font-bold text-slate-900">
                  {plan.title}
                </h3>

                <p className="mt-2 line-clamp-3 text-base leading-7 text-slate-500">
                  {plan.brief || plan.content || "No description provided."}
                </p>

                {plan.media && (
                  <div className="mt-4 overflow-hidden rounded-xl bg-slate-100">
                    {/\.(mp4|mov)(\?|$)/i.test(plan.media) ? (
                      <video
                        src={plan.media}
                        controls
                        className="max-h-52 w-full object-contain"
                      />
                    ) : (
                      <img
                        src={plan.media}
                        alt={plan.title}
                        className="max-h-52 w-full object-cover"
                      />
                    )}
                  </div>
                )}

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-base text-slate-500">
                  <p>
                    Planned date:{" "}
                    <span className="font-medium text-slate-700">
                      {plan.planned_date || "Not scheduled"}
                    </span>
                  </p>
                  <p>
                    Platforms:{" "}
                    <span className="font-medium capitalize text-slate-700">
                      {plan.platforms.join(", ")}
                    </span>
                  </p>
                  <p>
                    Campaign:{" "}
                    <span className="font-medium text-slate-700">
                      {plan.campaign ? `#${plan.campaign}` : "Standalone"}
                    </span>
                  </p>
                </div>

                {/* Edit and Delete Buttons */}
                <div className="mt-5 flex gap-3">
                  <button
                    type="button"
                    onClick={() => handleEditPlan(plan)}
                    className="flex-1 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-base font-semibold text-violet-700 transition hover:bg-violet-100"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeletePlan(plan)}
                    disabled={deletingPlanId === plan.id}
                    className="flex-1 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-base font-semibold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {deletingPlanId === plan.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="border-t border-slate-100 px-6 py-4 text-base text-slate-400">
          Showing {filteredPlans.length} of {plans.length} content plans
        </div>
      </section>
    </div>
  );
}
