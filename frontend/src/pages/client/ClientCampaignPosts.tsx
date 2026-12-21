
import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import {
  getClientCampaignPosts,
  type Post,
} from "@/services/userService";

export default function ClientCampaignPosts() {
  const { campaignId } = useParams<{ campaignId: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const campaignName = location.state?.campaignName || "Campaign";
  const clientId = location.state?.clientId;

  useEffect(() => {
    const loadPosts = async () => {
      try {
        setLoading(true);
        setError("");

        if (!campaignId || !clientId) {
          throw new Error("Campaign or workspace information is missing.");
        }

        const data = await getClientCampaignPosts(
          Number(clientId),
          Number(campaignId)
        );

        setPosts(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load campaign posts."
        );
      } finally {
        setLoading(false);
      }
    };

    loadPosts();
  }, [campaignId, clientId]);

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const statusStyle = (status: Post["status"]) => {
    switch (status) {
      case "approved":
        return "bg-green-100 text-green-700";
      case "pending_approval":
        return "bg-yellow-100 text-yellow-700";
      case "declined":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <button
          onClick={() => navigate("/client/campaigns")}
          className="mb-3 text-sm text-blue-600 hover:underline"
        >
          ← Back to Campaigns
        </button>

        <h1 className="text-2xl font-bold text-gray-900">
          {campaignName}
        </h1>

        <p className="text-sm text-gray-500">
          Campaign Posts · View Only
        </p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-gray-500">
          Loading campaign posts...
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-xl border bg-white p-10 text-center">
          <h3 className="text-lg font-semibold text-gray-800">
            No posts found
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            No posts are available for this campaign yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {posts.map((post) => (
            <div
              key={post.id}
              className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
            >
              {post.media && (
                <div className="h-52 bg-gray-100">
                  <img
                    src={post.media}
                    alt="Post media"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <div className="space-y-3 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-gray-700">
                    Post #{post.id}
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyle(
                      post.status
                    )}`}
                  >
                    {post.status.replace("_", " ")}
                  </span>
                </div>

                <p className="whitespace-pre-wrap text-sm text-gray-800">
                  {post.content}
                </p>

                {post.hashtags && (
                  <p className="text-sm text-blue-600">
                    {post.hashtags}
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  {post.platforms.map((platform) => (
                    <span
                      key={platform}
                      className="rounded-md bg-gray-100 px-2 py-1 text-xs capitalize text-gray-600"
                    >
                      {platform}
                    </span>
                  ))}
                </div>

                {post.decline_reason && (
                  <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    <strong>Decline reason:</strong> {post.decline_reason}
                  </div>
                )}

                <div className="border-t border-gray-100 pt-3 text-xs text-gray-500">
                  Created: {formatDate(post.created_at)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
