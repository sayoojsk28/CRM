import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";

import {
  getMyWorkspaces,
  getPosts,
  deletePost,
  publishPost,
  type ClientWorkspace,
  type Post,
} from "@/services/userService";

interface WorkspacePost extends Post {
  workspaceName: string;
}

export default function ViewPosts() {
  const [posts, setPosts] = useState<WorkspacePost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [publishingId, setPublishingId] = useState<number | null>(null);

  const loadPosts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const workspaces = await getMyWorkspaces();

      const results = await Promise.all(
        workspaces.map(async (workspace: ClientWorkspace) => {
          const workspacePosts = await getPosts(workspace.id);

          return workspacePosts.map((post) => ({
            ...post,
            workspaceName: workspace.name,
          }));
        })
      );

      setPosts(results.flat());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load posts."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  async function handleDelete(post: WorkspacePost) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this post?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(post.id);
      setError("");

      await deletePost(post.client, post.id);

      setPosts((current) =>
        current.filter((item) => item.id !== post.id)
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete post."
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function handlePublish(post: WorkspacePost) {
    const confirmed = window.confirm(
      "Are you sure you want to publish this post?"
    );

    if (!confirmed) return;

    try {
      setPublishingId(post.id);
      setError("");

      const result = await publishPost(post.client, post.id);

      console.log(
        "Publish result:",
        JSON.stringify(result, null, 2)
      );

      await loadPosts();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to publish post."
      );
    } finally {
      setPublishingId(null);
    }
  }

  if (loading) {
    return (
      <div className="p-6 text-base font-medium text-gray-600 dark:text-gray-300">
        Loading posts...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-gray-800 dark:text-white">
            Social Media Posts
          </h1>

          <p className="mt-2 text-base text-gray-500 dark:text-gray-400">
            View and manage your social media posts across workspaces.
          </p>
        </div>

        <Link
          to="/manager/create-post"
          className="inline-flex items-center justify-center rounded-lg bg-brand-500 px-5 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-brand-600"
        >
          + Create Post
        </Link>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-base text-red-700 dark:border-red-900 dark:bg-red-900/20 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Posts Table Container */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
        <table className="w-full min-w-[1000px] text-left text-base">
          <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/[0.02]">
            <tr>
              <th className="px-5 py-4 font-semibold text-gray-700 dark:text-gray-300">
                Workspace
              </th>

              <th className="px-5 py-4 font-semibold text-gray-700 dark:text-gray-300">
                Platform
              </th>

              <th className="px-5 py-4 font-semibold text-gray-700 dark:text-gray-300">
                Status
              </th>

              <th className="px-5 py-4 font-semibold text-gray-700 dark:text-gray-300">
                Created Date
              </th>

              <th className="px-5 py-4 text-center font-semibold text-gray-700 dark:text-gray-300">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
            {posts.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-12 text-center text-base text-gray-500 dark:text-gray-400"
                >
                  No posts found. Create your first post!
                </td>
              </tr>
            ) : (
              posts.map((post) => (
                <tr
                  key={`${post.client}-${post.id}`}
                  className="transition hover:bg-gray-50 dark:hover:bg-white/[0.02]"
                >
                  {/* Workspace */}
                  <td className="px-5 py-5 font-medium text-gray-800 dark:text-white">
                    {post.workspaceName}
                  </td>

                  {/* Platform */}
                  <td className="px-5 py-5">
                    <div className="flex flex-wrap gap-2">
                      {post.platforms.map((platform) => (
                        <span
                          key={platform}
                          className="rounded-full bg-blue-50 px-3 py-1.5 text-sm font-semibold capitalize text-blue-700 dark:bg-blue-900/20 dark:text-blue-400"
                        >
                          {platform}
                        </span>
                      ))}
                    </div>
                  </td>

                  {/* Status */}
                  <td className="px-5 py-5">
                    <span className="inline-flex rounded-full bg-gray-100 px-3 py-1.5 text-sm font-semibold capitalize text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      {post.status.replace("_", " ")}
                    </span>
                  </td>

                  {/* Created Date */}
                  <td className="px-5 py-5 text-base text-gray-600 dark:text-gray-400">
                    {new Date(post.created_at).toLocaleDateString()}
                  </td>

                  {/* Actions */}
                  <td className="px-5 py-5">
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {post.status === "approved" ? (
                        <button
                          type="button"
                          onClick={() => handlePublish(post)}
                          disabled={
                            publishingId === post.id ||
                            deletingId === post.id
                          }
                          className="inline-flex items-center justify-center rounded-lg border border-purple-200 bg-purple-50 px-4 py-2 text-sm font-semibold text-purple-700 transition hover:border-purple-300 hover:bg-purple-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-purple-900 dark:bg-purple-900/20 dark:text-purple-400 dark:hover:bg-purple-900/40"
                        >
                          {publishingId === post.id
                            ? "Publishing..."
                            : "Publish"}
                        </button>
                      ) : post.status === "published" ? (
                        <span className="inline-flex items-center justify-center rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-sm font-semibold text-green-700 dark:border-green-900 dark:bg-green-900/20 dark:text-green-400">
                          ✓ Published
                        </span>
                      ) : (
                        <>
                          {/* View */}
                          <Link
                            to={`/manager/posts/${post.client}/${post.id}`}
                            className="inline-flex items-center justify-center rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-sm font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-900/20 dark:text-blue-400 dark:hover:bg-blue-900/40"
                          >
                            View
                          </Link>

                          {/* Edit */}
                          <Link
                            to={`/manager/create-post/${post.client}/${post.id}`}
                            className="inline-flex items-center justify-center rounded-lg border border-green-200 bg-green-50 px-3.5 py-2 text-sm font-semibold text-green-700 transition hover:border-green-300 hover:bg-green-100 dark:border-green-900 dark:bg-green-900/20 dark:text-green-400 dark:hover:bg-green-900/40"
                          >
                            Edit
                          </Link>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => handleDelete(post)}
                            disabled={
                              deletingId === post.id ||
                              publishingId === post.id
                            }
                            className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-sm font-semibold text-red-700 transition hover:border-red-300 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40"
                          >
                            {deletingId === post.id
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
