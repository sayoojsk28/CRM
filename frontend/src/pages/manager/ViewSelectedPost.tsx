
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

import {
  getMyWorkspaces,
  getPosts,
  type ClientWorkspace,
  type Post,
} from "@/services/userService";

export default function ViewSelectedPost() {
  const { clientId, postId } = useParams();

  const [post, setPost] = useState<Post | null>(null);
  const [workspaceName, setWorkspaceName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadPost() {
      if (!clientId || !postId) {
        setError("Invalid post URL.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const [workspaces, posts] = await Promise.all([
          getMyWorkspaces(),
          getPosts(Number(clientId)),
        ]);

        const workspace = workspaces.find(
          (item: ClientWorkspace) => item.id === Number(clientId)
        );

        if (!workspace) {
          throw new Error("Workspace not found or access denied.");
        }

        const selectedPost = posts.find(
          (item) => item.id === Number(postId)
        );

        if (!selectedPost) {
          throw new Error("Post not found.");
        }

        setWorkspaceName(workspace.name);
        setPost(selectedPost);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load post."
        );
      } finally {
        setLoading(false);
      }
    }

    loadPost();
  }, [clientId, postId]);

  const isVideo = (mediaUrl: string) => {
    return /\.(mp4|mov)(\?.*)?$/i.test(mediaUrl);
  };

  if (loading) {
    return <div className="p-6">Loading post...</div>;
  }

  if (error || !post) {
    return (
      <div className="space-y-4 p-6">
        <p className="text-sm text-red-600">
          {error || "Post not found."}
        </p>

        <Link
          to="/manager/posts"
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          Back to Posts
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800 dark:text-white">
            Post Details
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            View the complete details of this post.
          </p>
        </div>

        <div className="flex gap-3">
          <Link
            to={`/manager/create-post/${post.client}/${post.id}`}
            className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
          >
            Edit Post
          </Link>

          <Link
            to="/manager/posts"
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
          >
            Back
          </Link>
        </div>
      </div>

      <div className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
        {/* Basic Details */}
        <section>
          <h2 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white">
            Basic Information
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-gray-500">Workspace</p>
              <p className="mt-1 font-medium text-gray-800 dark:text-white">
                {workspaceName}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Status</p>
              <p className="mt-1 font-medium capitalize text-gray-800 dark:text-white">
                {post.status.replace("_", " ")}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Created Date</p>
              <p className="mt-1 text-gray-800 dark:text-white">
                {new Date(post.created_at).toLocaleString()}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Last Updated</p>
              <p className="mt-1 text-gray-800 dark:text-white">
                {new Date(post.updated_at).toLocaleString()}
              </p>
            </div>
          </div>
        </section>

        <div className="border-t border-gray-200 dark:border-gray-800" />

        {/* Platforms */}
        <section>
          <h2 className="mb-3 text-lg font-semibold text-gray-800 dark:text-white">
            Platforms
          </h2>

          <div className="flex flex-wrap gap-2">
            {post.platforms.map((platform) => (
              <span
                key={platform}
                className="rounded-full bg-blue-50 px-3 py-1.5 text-sm font-medium capitalize text-blue-700"
              >
                {platform}
              </span>
            ))}
          </div>
        </section>

        <div className="border-t border-gray-200 dark:border-gray-800" />

        {/* Caption */}
        <section>
          <h2 className="mb-3 text-lg font-semibold text-gray-800 dark:text-white">
            Caption / Content
          </h2>

          <p className="whitespace-pre-wrap text-sm leading-7 text-gray-700 dark:text-gray-300">
            {post.content}
          </p>
        </section>

        {/* Hashtags */}
        {post.hashtags && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-gray-800 dark:text-white">
              Hashtags
            </h2>

            <p className="whitespace-pre-wrap text-sm text-blue-600">
              {post.hashtags}
            </p>
          </section>
        )}

        {/* Media */}
        {post.media && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-gray-800 dark:text-white">
              Uploaded Media
            </h2>

            <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700">
              {isVideo(post.media) ? (
                <video
                  src={post.media}
                  controls
                  className="max-h-[500px] w-full bg-black"
                />
              ) : (
                <img
                  src={post.media}
                  alt="Post media"
                  className="max-h-[500px] w-full object-contain"
                />
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
