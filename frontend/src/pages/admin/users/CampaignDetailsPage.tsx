
import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";

import {
  getCampaign,
  getWorkspaces,
  type Campaign,
  type Workspace,
} from "@/services/userService";

type CampaignPost = {
  id: number;
  content: string;
  hashtags: string;
  platforms: string[];
  status: string;
  media: string | null;
  created_at: string;
};

type CampaignDetails = Campaign & {
  posts: CampaignPost[];
};

export default function CampaignDetailsPage() {
  const { campaignId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const stateClientId = (
    location.state as { clientId?: number } | null
  )?.clientId;

  const [campaign, setCampaign] = useState<CampaignDetails | null>(null);
  const [workspaceName, setWorkspaceName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadCampaign() {
      if (!campaignId) {
        setError("Campaign ID is missing.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        let clientId = stateClientId;

        if (!clientId) {
          const workspaces: Workspace[] = await getWorkspaces();

          for (const workspace of workspaces) {
            try {
              const service = await import("@/services/userService");
              const campaigns = await service.getCampaigns(workspace.id);

              const found = campaigns.find(
                (item) => item.id === Number(campaignId)
              );

              if (found) {
                clientId = workspace.id;
                break;
              }
            } catch {
              // Continue checking other workspaces.
            }
          }
        }

        if (!clientId) {
          throw new Error("Unable to find the campaign workspace.");
        }

        const data = await getCampaign(clientId, Number(campaignId));
        setCampaign(data as CampaignDetails);

        const workspaces = await getWorkspaces();
        const workspace = workspaces.find(
          (item) => item.id === clientId
        );

        setWorkspaceName(workspace?.name ?? `Workspace #${clientId}`);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load campaign details."
        );
      } finally {
        setLoading(false);
      }
    }

    loadCampaign();
  }, [campaignId, stateClientId]);

  const isVideo = (mediaUrl: string) =>
    /\.(mp4|mov|webm|ogg)(\?.*)?$/i.test(mediaUrl);

  if (loading) {
    return (
      <div className="p-12 text-center text-lg text-slate-500">
        Loading campaign...
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="space-y-5">
        <button
          onClick={() => navigate("/admin/campaigns")}
          className="text-sm font-semibold text-violet-600 hover:text-violet-800"
        >
          ← Back to Campaigns
        </button>

        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-600">
          {error || "Campaign not found."}
        </div>
      </div>
    );
  }

  const statusStyle: Record<string, string> = {
    active: "bg-emerald-50 text-emerald-700",
    planned: "bg-blue-50 text-blue-700",
    completed: "bg-violet-50 text-violet-700",
    cancelled: "bg-red-50 text-red-600",
    draft: "bg-slate-100 text-slate-600",
  };

  return (
    <div className="min-h-screen space-y-8 bg-[#f8f9fc] p-1">
      {/* Header */}
      <section>
        <button
          onClick={() => navigate("/admin/campaigns")}
          className="mb-5 text-sm font-semibold text-violet-600 hover:text-violet-800"
        >
          ← Back to Campaigns
        </button>

        <p className="text-base font-bold uppercase tracking-[0.2em] text-violet-600">
          Administration
        </p>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              {campaign.name}
            </h1>
            <p className="mt-2 text-lg text-slate-500">
              Campaign #{campaign.id} · {workspaceName}
            </p>
          </div>

          <span
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              statusStyle[campaign.status] ??
              "bg-slate-100 text-slate-600"
            }`}
          >
            {campaign.status.charAt(0).toUpperCase() +
              campaign.status.slice(1)}
          </span>
        </div>
      </section>

      {/* Summary Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Total Posts</p>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {campaign.posts?.length ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Start Date</p>
          <p className="mt-3 text-xl font-bold text-slate-900">
            {campaign.start_date}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">End Date</p>
          <p className="mt-3 text-xl font-bold text-slate-900">
            {campaign.end_date}
          </p>
        </div>
      </section>

      {/* Campaign Information */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">
          Campaign Information
        </h2>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-slate-500">Objective</p>
            <p className="mt-2 text-base text-slate-800">
              {campaign.objective || "No objective provided."}
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-500">Description</p>
            <p className="mt-2 whitespace-pre-wrap text-base text-slate-800">
              {campaign.description || "No description provided."}
            </p>
          </div>
        </div>
      </section>

      {/* Campaign Posts */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-6">
          <h2 className="text-xl font-bold text-slate-900">
            Campaign Posts
          </h2>
          <p className="mt-1 text-base text-slate-500">
            {campaign.posts?.length ?? 0} posts associated with this campaign.
          </p>
        </div>

        {!campaign.posts || campaign.posts.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            No posts have been added to this campaign yet.
          </div>
        ) : (
          <div className="space-y-6 bg-slate-50 p-4 sm:p-6">
            {campaign.posts.map((post) => (
              <article
                key={post.id}
                className="mx-auto max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                {/* Post Header */}
                <div className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 text-sm font-bold uppercase text-white">
                      {post.platforms?.[0]?.charAt(0) || "P"}
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Campaign Post #{post.id}
                      </p>
                      <p className="text-xs capitalize text-slate-500">
                        {post.platforms?.join(" • ") || "No platform"}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      post.status === "approved"
                        ? "bg-emerald-50 text-emerald-700"
                        : post.status === "pending_approval"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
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
                      >
                        Your browser does not support video playback.
                      </video>
                    ) : (
                      <img
                        src={post.media}
                        alt={`Post ${post.id}`}
                        className="max-h-[500px] w-full object-contain"
                      />
                    )}
                  </div>
                )}

                {/* Caption and Hashtags */}
                <div className="space-y-3 p-4">
                  <p className="whitespace-pre-wrap text-sm leading-6 text-slate-800">
                    {post.content || "No caption added."}
                  </p>

                  {post.hashtags && (
                    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-blue-600">
                      {post.hashtags}
                    </p>
                  )}

                  <div className="border-t border-slate-100 pt-3">
                    <p className="text-xs text-slate-400">
                      Created: {new Date(post.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
