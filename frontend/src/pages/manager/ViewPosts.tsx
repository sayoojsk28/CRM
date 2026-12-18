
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
    return <div className="p-6">Loading posts...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800 dark:text-white">
            Social Media Posts
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            View and manage your social media posts across workspaces.
          </p>
        </div>

        <Link
          to="/manager/create-post"
          className="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600"
        >
          + Create Post
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/[0.02]">
            <tr>
              <th className="px-5 py-4 font-medium text-gray-600 dark:text-gray-300">
                Workspace
              </th>
              <th className="px-5 py-4 font-medium text-gray-600 dark:text-gray-300">
                Platform
              </th>
              <th className="px-5 py-4 font-medium text-gray-600 dark:text-gray-300">
                Status
              </th>
              <th className="px-5 py-4 font-medium text-gray-600 dark:text-gray-300">
                Created Date
              </th>
              <th className="px-5 py-4 text-center font-medium text-gray-600 dark:text-gray-300">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
            {posts.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-10 text-center text-gray-500"
                >
                  No posts found. Create your first post!
                </td>
              </tr>
            ) : (
              posts.map((post) => (
                <tr key={`${post.client}-${post.id}`}>
                  <td className="px-5 py-4 text-gray-800 dark:text-white">
                    {post.workspaceName}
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
                    <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium capitalize text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      {post.status.replace("_", " ")}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-gray-600 dark:text-gray-400">
                    {new Date(post.created_at).toLocaleDateString()}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center justify-center gap-3">
                      <Link
                        to={`/manager/posts/${post.client}/${post.id}`}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        View
                      </Link>

                      <Link
                        to={`/manager/create-post/${post.client}/${post.id}`}
                        className="font-medium text-green-600 hover:underline"
                      >
                        Edit
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleDelete(post)}
                        disabled={deletingId === post.id}
                        className="font-medium text-red-600 hover:underline disabled:opacity-50"
                      >
                        {deletingId === post.id ? "Deleting..." : "Delete"}
                      </button>
                      {post.status === "approved" && (
  <button
    type="button"
    onClick={() => handlePublish(post)}
    disabled={publishingId === post.id}
    className="font-medium text-purple-600 hover:underline disabled:opacity-50"
  >
    {publishingId === post.id ? "Publishing..." : "Publish"}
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
    </div>
  );
}
