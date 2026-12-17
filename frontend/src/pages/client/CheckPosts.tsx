
import { useEffect, useState } from "react";
import {
  getClientPendingPosts,
  approveClientPost,
  declineClientPost,
  type Post,
} from "@/services/userService";

export default function CheckPosts() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showDeclineForm, setShowDeclineForm] = useState(false);
  const [declineReason, setDeclineReason] = useState("");

  useEffect(() => {
    loadPosts();
  }, []);

  async function loadPosts() {
    try {
      setLoading(true);
      setError("");

      const data = await getClientPendingPosts();
      setPosts(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load posts."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove() {
    if (!selectedPost) return;

    try {
      setProcessing(true);
      setError("");

      await approveClientPost(selectedPost.id);

      setPosts((current) =>
        current.filter((post) => post.id !== selectedPost.id)
      );

      setSelectedPost(null);
      setSuccess("Post approved and sent to manager.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to approve post."
      );
    } finally {
      setProcessing(false);
    }
  }

  async function handleDecline() {
    if (!selectedPost) return;

    if (!declineReason.trim()) {
      setError("Please enter a reason for declining this post.");
      return;
    }

    try {
      setProcessing(true);
      setError("");

      await declineClientPost(
        selectedPost.id,
        declineReason.trim()
      );

      setPosts((current) =>
        current.filter((post) => post.id !== selectedPost.id)
      );

      setSelectedPost(null);
      setShowDeclineForm(false);
      setDeclineReason("");

      setSuccess("Post declined and manager has been notified.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to decline post."
      );
    } finally {
      setProcessing(false);
    }
  }

  function closePreview() {
    if (processing) return;

    setSelectedPost(null);
    setShowDeclineForm(false);
    setDeclineReason("");
    setError("");
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function renderMedia(post: Post) {
    if (!post.media) {
      return (
        <div className="flex aspect-square items-center justify-center bg-gray-100 text-sm text-gray-400 dark:bg-gray-800">
          No media uploaded
        </div>
      );
    }

    const isVideo = /\.(mp4|mov|webm)(\?.*)?$/i.test(post.media);

    if (isVideo) {
      return (
        <video
          src={post.media}
          controls
          className="max-h-[500px] w-full bg-black object-contain"
        />
      );
    }

    return (
      <img
        src={post.media}
        alt="Post media"
        className="max-h-[500px] w-full bg-gray-100 object-contain dark:bg-gray-800"
      />
    );
  }

  function renderCaption(post: Post) {
    return (
      <div className="space-y-2 whitespace-pre-wrap break-words p-4">
        <p className="text-sm text-gray-800 dark:text-gray-200">
          {post.content}
        </p>

        {post.hashtags && (
          <p className="text-sm text-blue-600 dark:text-blue-400">
            {post.hashtags}
          </p>
        )}
      </div>
    );
  }

  function InstagramPreview({ post }: { post: Post }) {
    return (
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
        <div className="flex items-center gap-3 border-b border-gray-200 p-3 dark:border-gray-700">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 text-xs font-bold text-white">
            IG
          </div>
          <span className="text-sm font-semibold text-gray-800 dark:text-white">
            Instagram Preview
          </span>
        </div>

        {renderMedia(post)}

        {renderCaption(post)}
      </div>
    );
  }

  function FacebookPreview({ post }: { post: Post }) {
    return (
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
        <div className="flex items-center gap-3 border-b border-gray-200 p-3 dark:border-gray-700">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
            f
          </div>
          <span className="text-sm font-semibold text-gray-800 dark:text-white">
            Facebook Preview
          </span>
        </div>

        {renderCaption(post)}

        {renderMedia(post)}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-500">
        Loading posts...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-800 dark:text-white">
          Check Posts
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Review and approve posts submitted by your manager.
        </p>
      </div>

      {/* Success Message */}
      {success && (
        <div className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700 dark:border-green-800 dark:bg-green-900/20 dark:text-green-400">
          <span>{success}</span>
          <button
            onClick={() => setSuccess("")}
            className="font-semibold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
          <span>{error}</span>
          <button
            onClick={() => setError("")}
            className="font-semibold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Posts Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <div>
            <h2 className="font-semibold text-gray-800 dark:text-white">
              Posts for Review
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {posts.length} post{posts.length !== 1 ? "s" : ""} awaiting review
            </p>
          </div>

          <button
            onClick={loadPosts}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Refresh
          </button>
        </div>

        {posts.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <div className="mb-3 text-4xl">✓</div>
            <h3 className="font-semibold text-gray-800 dark:text-white">
              No posts to review
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              All submitted posts have been reviewed.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left">
              <thead className="bg-gray-50 dark:bg-gray-800/50">
                <tr>
                  <th className="px-5 py-3 text-xs font-semibold uppercase text-gray-500">
                    Post ID
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase text-gray-500">
                    Post Type
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase text-gray-500">
                    Platforms
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase text-gray-500">
                    Created Date
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase text-gray-500">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {posts.map((post) => (
                  <tr
                    key={post.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-800/30"
                  >
                    <td className="px-5 py-4 text-sm font-medium text-gray-800 dark:text-white">
                      #{post.id}
                    </td>

                    <td className="px-5 py-4">
                      <div className="text-sm font-medium text-gray-800 dark:text-white">
                        {post.campaign ? "Campaign" : "Standalone"}
                      </div>
                      {post.campaign_name && (
                        <div className="mt-1 text-xs text-gray-500">
                          {post.campaign_name}
                        </div>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-2">
                        {post.platforms.map((platform) => (
                          <span
                            key={platform}
                            className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium capitalize text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                          >
                            {platform}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                      {formatDate(post.created_at)}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        onClick={() => {
                          setSelectedPost(post);
                          setError("");
                        }}
                        className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
                      >
                        View Post
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Post Preview Modal */}
      {selectedPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={closePreview}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl dark:bg-gray-900"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white px-5 py-4 dark:border-gray-700 dark:bg-gray-900">
              <div>
                <h2 className="font-semibold text-gray-800 dark:text-white">
                  Post Preview #{selectedPost.id}
                </h2>
                <p className="mt-1 text-xs capitalize text-gray-500">
                  {selectedPost.campaign
                    ? `Campaign: ${selectedPost.campaign_name || "Unnamed campaign"}`
                    : "Standalone Post"}
                </p>
              </div>

              <button
                onClick={closePreview}
                disabled={processing}
                className="rounded-lg px-3 py-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                ✕
              </button>
            </div>

            {/* Preview Content */}
            <div className="space-y-6 p-5">
              {selectedPost.platforms.includes("instagram") && (
                <InstagramPreview post={selectedPost} />
              )}

              {selectedPost.platforms.includes("facebook") && (
                <FacebookPreview post={selectedPost} />
              )}
            </div>

            {/* Decline Form */}
            {showDeclineForm && (
              <div className="mx-5 mb-5 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-900/10">
                <label className="mb-2 block text-sm font-semibold text-gray-800 dark:text-white">
                  Reason for declining
                </label>

                <textarea
                  rows={4}
                  value={declineReason}
                  onChange={(event) => setDeclineReason(event.target.value)}
                  placeholder="Explain what needs to be changed..."
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-red-400 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />

                <div className="mt-3 flex justify-end gap-3">
                  <button
                    onClick={() => {
                      setShowDeclineForm(false);
                      setDeclineReason("");
                      setError("");
                    }}
                    disabled={processing}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300"
                  >
                    Cancel
                  </button>

                  <button
                    onClick={handleDecline}
                    disabled={processing || !declineReason.trim()}
                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    {processing ? "Submitting..." : "Submit Decline"}
                  </button>
                </div>
              </div>
            )}

            {/* Modal Actions */}
            {!showDeclineForm && (
              <div className="flex flex-wrap justify-end gap-3 border-t border-gray-200 p-5 dark:border-gray-700">
                <button
                  onClick={() => setShowDeclineForm(true)}
                  disabled={processing}
                  className="rounded-lg border border-red-300 px-5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20"
                >
                  Decline
                </button>

                <button
                  onClick={handleApprove}
                  disabled={processing}
                  className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
                >
                  {processing ? "Processing..." : "Approve"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
