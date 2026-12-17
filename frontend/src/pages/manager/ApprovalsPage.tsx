
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";

import {
  getMyWorkspaces,
  getPosts,
  type ClientWorkspace,
  type Post,
} from "@/services/userService";

interface WorkspacePost extends Post {
  workspaceName: string;
}

export default function ApprovalsPage() {
  const [posts, setPosts] = useState<WorkspacePost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedbackPost, setFeedbackPost] = useState<WorkspacePost | null>(null);
  const [publishingId, setPublishingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");

  const loadPosts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const workspaces = await getMyWorkspaces();

      const results = await Promise.all(
        workspaces.map(async (workspace: ClientWorkspace) => {
          const workspacePosts = await getPosts(workspace.id);

          return workspacePosts
            .filter(
              (post) =>
                post.status === "approved" || post.status === "declined"
            )
            .map((post) => ({
              ...post,
              workspaceName: workspace.name,
            }));
        })
      );

      setPosts(results.flat());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load approved and declined posts."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  function handlePublish(post: WorkspacePost) {
    // Dummy action for now. Actual publishing integration will be added later.
    setPublishingId(post.id);
    setMessage(`Post #${post.id} is ready for publishing integration.`);
    setPublishingId(null);
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  if (loading) {
    return <div className="p-6">Loading approval records...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800 dark:text-white">
            Approved & Declined Posts
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Review client decisions, feedback and approved posts.
          </p>
        </div>

        <button
          type="button"
          onClick={loadPosts}
          className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
          {message}
          <button onClick={() => setMessage("")}>✕</button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/[0.02]">
            <tr>
              <th className="px-5 py-4 font-medium text-gray-600 dark:text-gray-300">
                Workspace
              </th>
              <th className="px-5 py-4 font-medium text-gray-600 dark:text-gray-300">
                Post
              </th>
              <th className="px-5 py-4 font-medium text-gray-600 dark:text-gray-300">
                Platform
              </th>
              <th className="px-5 py-4 font-medium text-gray-600 dark:text-gray-300">
                Client Decision
              </th>
              <th className="px-5 py-4 font-medium text-gray-600 dark:text-gray-300">
                Date
              </th>
              <th className="px-5 py-4 text-center font-medium text-gray-600 dark:text-gray-300">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
            {posts.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-gray-500">
                  No approved or declined posts found.
                </td>
              </tr>
            ) : (
              posts.map((post) => (
                <tr key={`${post.client}-${post.id}`}>
                  <td className="px-5 py-4 text-gray-800 dark:text-white">
                    {post.workspaceName}
                  </td>

                  <td className="px-5 py-4">
                    <div className="font-medium text-gray-800 dark:text-white">
                      #{post.id}
                    </div>
                    <div className="mt-1 text-xs text-gray-500">
                      {post.campaign
                        ? `Campaign${post.campaign_name ? `: ${post.campaign_name}` : ""}`
                        : "Standalone"}
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-1">
                      {post.platforms.map((platform) => (
                        <span
                          key={platform}
                          className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium capitalize text-blue-700"
                        >
                          {platform}
                        </span>
                      ))}
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    {post.status === "approved" ? (
                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                        Approved
                      </span>
                    ) : (
                      <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
                        Declined
                      </span>
                    )}
                  </td>

                  <td className="px-5 py-4 text-gray-600 dark:text-gray-400">
                    {formatDate(post.updated_at)}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
                      {post.status === "declined" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setFeedbackPost(post)}
                            className="font-medium text-blue-600 hover:underline"
                          >
                            View Feedback
                          </button>

                          <Link
                            to={
                              post.campaign
                                ? `/manager/create-post/${post.client}/${post.id}?campaign=${post.campaign}`
                                : `/manager/create-post/${post.client}/${post.id}`
                            }
                            className="font-medium text-green-600 hover:underline"
                          >
                            Edit Post
                          </Link>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handlePublish(post)}
                          disabled={publishingId === post.id}
                          className="font-medium text-violet-600 hover:underline disabled:opacity-50"
                        >
                          Publish
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Feedback Modal */}
      {feedbackPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setFeedbackPost(null)}
        >
          <div
            className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-800 dark:text-white">
                Client Feedback – Post #{feedbackPost.id}
              </h2>

              <button
                onClick={() => setFeedbackPost(null)}
                className="text-gray-500 hover:text-gray-800 dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm leading-7 text-gray-700 dark:border-red-900 dark:bg-red-900/10 dark:text-gray-300">
              {feedbackPost.decline_reason?.trim() ||
                "No feedback reason was provided."}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setFeedbackPost(null)}
                className="rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-700 dark:bg-white dark:text-gray-900"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
