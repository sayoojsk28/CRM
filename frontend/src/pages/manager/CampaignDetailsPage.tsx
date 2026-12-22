
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";

import {
  getMyWorkspaces,
  getCampaign,
  getCampaigns,
  updateCampaign,
  deleteCampaign,
  deleteCampaignPost,
  type ClientWorkspace,
  type Campaign,
  type CampaignPost,
  type CampaignPayload,
} from "@/services/userService";

export default function CampaignDetailsPage() {
  const { campaignId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const navigationState = location.state as { clientId?: number } | null;

  const [clientId, setClientId] = useState<number | null>(
    navigationState?.clientId ?? null
  );
  const [workspaceName, setWorkspaceName] = useState("");
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [posts, setPosts] = useState<CampaignPost[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState<CampaignPayload | null>(null);

  useEffect(() => {
    async function loadCampaign() {
      if (!campaignId) {
        setError("Invalid campaign URL.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const workspaces = await getMyWorkspaces();

        let selectedClientId = clientId;

        if (!selectedClientId) {
          const matchingCampaigns = await Promise.all(
            workspaces.map(async (workspace) => {
              try {
                const exists = await getCampaignsForWorkspace(
                  workspace.id,
                  Number(campaignId)
                );
                return exists ? workspace : null;
              } catch {
                return null;
              }
            })
          );

          const matchingWorkspace = matchingCampaigns.find(
            (workspace) => workspace !== null
          );

          if (!matchingWorkspace) {
            throw new Error("Campaign not found or access denied.");
          }

          selectedClientId = matchingWorkspace.id;
          setClientId(selectedClientId);
        }

        const workspace = workspaces.find(
          (item: ClientWorkspace) => item.id === selectedClientId
        );

        if (!workspace) {
          throw new Error("Workspace not found or access denied.");
        }

        const data = await getCampaign(
          selectedClientId,
          Number(campaignId)
        );

        setWorkspaceName(workspace.name);
        setCampaign(data);
        setPosts(
          (data as Campaign & { posts?: CampaignPost[] }).posts ?? []
        );
        setForm({
          name: data.name,
          description: data.description,
          objective: data.objective,
          start_date: data.start_date,
          end_date: data.end_date,
          status: data.status,
        });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load campaign."
        );
      } finally {
        setLoading(false);
      }
    }

    loadCampaign();
  }, [campaignId]);

  const updateForm = (
    field: keyof CampaignPayload,
    value: string
  ) => {
    setForm((previous) =>
      previous ? { ...previous, [field]: value } : previous
    );
  };

  const handleUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!clientId || !campaignId || !form) return;

    try {
      setSaving(true);
      setError("");

      const updated = await updateCampaign(
        clientId,
        Number(campaignId),
        form
      );

      setCampaign(updated);
      setEditing(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update campaign."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!clientId || !campaignId) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this campaign?"
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setError("");

      await deleteCampaign(clientId, Number(campaignId));
      navigate("/manager/campaigns");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete campaign."
      );
      setDeleting(false);
    }
  };

  const handleDeletePost = async (postId: number) => {
    if (!clientId || !campaignId) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this post?"
    );

    if (!confirmed) return;

    try {
      await deleteCampaignPost(
        clientId,
        Number(campaignId),
        postId
      );

      setPosts((previous) =>
        previous.filter((post) => post.id !== postId)
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete post."
      );
    }
  };

  const isVideo = (mediaUrl: string) =>
    /\.(mp4|mov|webm|ogg)(\?.*)?$/i.test(mediaUrl);

  if (loading) {
    return <div className="p-8 text-lg">Loading campaign...</div>;
  }

  if (error && !campaign) {
    return (
      <div className="space-y-4 p-6">
        <p className="text-base text-red-600">{error}</p>
        <Link
          to="/manager/campaigns"
          className="text-base font-semibold text-blue-600 hover:underline"
        >
          Back to Campaigns
        </Link>
      </div>
    );
  }

  if (!campaign || !form) {
    return <div className="p-8 text-lg">Campaign not found.</div>;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 dark:text-white">
            Campaign Details
          </h1>
          <p className="mt-2 text-base text-gray-500">
            View and manage this campaign and its posts.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setEditing((previous) => !previous)}
            className="rounded-lg bg-brand-500 px-5 py-3 text-base font-semibold text-white hover:bg-brand-600"
          >
            {editing ? "Cancel Edit" : "Edit Campaign"}
          </button>

          <button
            onClick={handleDelete}
            disabled={deleting}
            className="rounded-lg bg-red-600 px-5 py-3 text-base font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {deleting ? "Deleting..." : "Delete Campaign"}
          </button>

          <Link
            to="/manager/campaigns"
            className="rounded-lg border border-gray-300 px-5 py-3 text-base font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
          >
            Back
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-base text-red-600">
          {error}
        </div>
      )}

      {/* Campaign Information */}
      <div className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
        {editing ? (
          <form onSubmit={handleUpdate} className="space-y-5">
            <h2 className="text-2xl font-semibold text-gray-800 dark:text-white">
              Edit Campaign
            </h2>

            <div>
              <label className="mb-2 block text-base font-semibold text-gray-600 dark:text-gray-300">
                Campaign Name
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => updateForm("name", e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-base dark:border-gray-700 dark:bg-transparent"
              />
            </div>

            <div>
              <label className="mb-2 block text-base font-semibold text-gray-600 dark:text-gray-300">
                Description
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) =>
                  updateForm("description", e.target.value)
                }
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-base dark:border-gray-700 dark:bg-transparent"
              />
            </div>

            <div>
              <label className="mb-2 block text-base font-semibold text-gray-600 dark:text-gray-300">
                Objective
              </label>
              <textarea
                rows={3}
                value={form.objective}
                onChange={(e) =>
                  updateForm("objective", e.target.value)
                }
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-base dark:border-gray-700 dark:bg-transparent"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-base font-semibold text-gray-600 dark:text-gray-300">
                  Start Date
                </label>
                <input
                  required
                  type="date"
                  value={form.start_date}
                  onChange={(e) =>
                    updateForm("start_date", e.target.value)
                  }
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-base dark:border-gray-700 dark:bg-transparent"
                />
              </div>

              <div>
                <label className="mb-2 block text-base font-semibold text-gray-600 dark:text-gray-300">
                  End Date
                </label>
                <input
                  required
                  type="date"
                  min={form.start_date}
                  value={form.end_date}
                  onChange={(e) =>
                    updateForm("end_date", e.target.value)
                  }
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-base dark:border-gray-700 dark:bg-transparent"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-base font-semibold text-gray-600 dark:text-gray-300">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => updateForm("status", e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-base dark:border-gray-700 dark:bg-transparent"
              >
                <option value="draft">Draft</option>
                <option value="planned">Planned</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-brand-500 px-6 py-3 text-base font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        ) : (
          <>
            <section>
              <h2 className="mb-5 text-2xl font-semibold text-gray-800 dark:text-white">
                Basic Information
              </h2>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-base text-gray-500">Campaign Name</p>
                  <p className="mt-1 text-lg font-semibold text-gray-800 dark:text-white">
                    {campaign.name}
                  </p>
                </div>

                <div>
                  <p className="text-base text-gray-500">Workspace</p>
                  <p className="mt-1 text-lg font-semibold text-gray-800 dark:text-white">
                    {workspaceName}
                  </p>
                </div>

                <div>
                  <p className="text-base text-gray-500">Status</p>
                  <p className="mt-1 text-lg font-semibold capitalize text-gray-800 dark:text-white">
                    {campaign.status}
                  </p>
                </div>

                <div>
                  <p className="text-base text-gray-500">Campaign Period</p>
                  <p className="mt-1 text-base text-gray-800 dark:text-white">
                    {campaign.start_date} — {campaign.end_date}
                  </p>
                </div>

                <div>
                  <p className="text-base text-gray-500">Created Date</p>
                  <p className="mt-1 text-base text-gray-800 dark:text-white">
                    {new Date(campaign.created_at).toLocaleString()}
                  </p>
                </div>

                <div>
                  <p className="text-base text-gray-500">Last Updated</p>
                  <p className="mt-1 text-base text-gray-800 dark:text-white">
                    {new Date(campaign.updated_at).toLocaleString()}
                  </p>
                </div>
              </div>
            </section>

            <div className="border-t border-gray-200 dark:border-gray-800" />

            <section>
              <h2 className="mb-3 text-2xl font-semibold text-gray-800 dark:text-white">
                Description
              </h2>
              <p className="whitespace-pre-wrap text-base leading-8 text-gray-700 dark:text-gray-300">
                {campaign.description || "No description provided."}
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-2xl font-semibold text-gray-800 dark:text-white">
                Objective
              </h2>
              <p className="whitespace-pre-wrap text-base leading-8 text-gray-700 dark:text-gray-300">
                {campaign.objective || "No objective provided."}
              </p>
            </section>
          </>
        )}
      </div>

      {/* Campaign Posts */}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 p-6 dark:border-gray-800">
          <div>
            <h2 className="text-2xl font-semibold text-gray-800 dark:text-white">
              Campaign Posts
            </h2>
            <p className="mt-2 text-base text-gray-500">
              {posts.length} posts in this campaign.
            </p>
          </div>

          <Link
            to={`/manager/create-post/${clientId}?campaign=${campaign.id}`}
            className="rounded-lg bg-brand-500 px-5 py-3 text-base font-semibold text-white hover:bg-brand-600"
          >
            + Create Post
          </Link>
        </div>

        {posts.length === 0 ? (
          <div className="p-10 text-center text-base text-gray-500">
            No posts have been added to this campaign yet.
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-800">
            {posts.map((post) => (
              <article
                key={post.id}
                className="mx-auto max-w-2xl overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900"
              >
                {/* Post Header */}
                <div className="flex items-center justify-between p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 text-base font-bold text-white">
                      {post.platforms[0]?.charAt(0).toUpperCase() || "P"}
                    </div>

                    <div>
                      <p className="text-base font-semibold text-gray-800 dark:text-white">
                        Campaign Post #{post.id}
                      </p>
                      <p className="text-sm capitalize text-gray-500">
                        {post.platforms.join(" • ")}
                      </p>
                    </div>
                  </div>

                  <span className="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-semibold capitalize text-slate-700 dark:bg-gray-800 dark:text-gray-300">
                    {post.status.replace("_", " ")}
                  </span>
                </div>

                {/* Post Media */}
                {post.media && (
                  <div className="bg-black">
                    {isVideo(post.media) ? (
                      <video
                        src={post.media}
                        controls
                        className="max-h-[500px] w-full object-contain"
                      />
                    ) : (
                      <img
                        src={post.media}
                        alt={`Post ${post.id}`}
                        className="max-h-[500px] w-full object-contain"
                      />
                    )}
                  </div>
                )}

                {/* Post Content */}
                <div className="space-y-4 p-5">
                  <p className="whitespace-pre-wrap text-base leading-7 text-gray-800 dark:text-gray-200">
                    {post.content || "No caption added."}
                  </p>

                  {post.hashtags && (
                    <p className="whitespace-pre-wrap break-words text-base leading-7 text-blue-600 dark:text-blue-400">
                      {post.hashtags}
                    </p>
                  )}

                  <div className="border-t border-gray-100 pt-3 dark:border-gray-800">
                    <p className="text-sm text-gray-400">
                      Created: {new Date(post.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Post Actions */}
                <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4 dark:border-gray-800">
                  <div className="flex gap-3">
                    <Link
                      to={`/manager/create-post/${clientId}/${post.id}?campaign=${campaign.id}`}
                      className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
                    >
                      Edit Post
                    </Link>

                    <button
                      onClick={() => handleDeletePost(post.id)}
                      className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>

                  <span className="text-sm text-gray-400">
                    Post #{post.id}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// This helper searches the manager's accessible workspaces for a campaign.
async function getCampaignsForWorkspace(
  clientId: number,
  campaignId: number
): Promise<boolean> {
  const campaigns = await getCampaigns(clientId);
  return campaigns.some((item) => item.id === campaignId);
}
