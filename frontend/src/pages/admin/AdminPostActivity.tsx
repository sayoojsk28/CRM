
import { useEffect, useMemo, useState } from "react";
import {
  getAdminPostActivity,
  getAdminPosts,
  type PostActivity,
  type Post,
} from "@/services/userService";

const PAGE_SIZE = 10;

const formatDate = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

const actionStyles: Record<string, string> = {
  create: "bg-blue-50 text-blue-700",
  update: "bg-amber-50 text-amber-700",
  approve: "bg-green-50 text-green-700",
  decline: "bg-red-50 text-red-700",
  publish: "bg-purple-50 text-purple-700",
  delete: "bg-gray-100 text-gray-700",
};

export default function AdminPostActivity() {
  const [activities, setActivities] = useState<PostActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [clientFilter, setClientFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [postLoading, setPostLoading] = useState(false);
  const [postError, setPostError] = useState("");

  useEffect(() => {
    const loadActivities = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getAdminPostActivity();
        setActivities(response.results);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load post activity."
        );
      } finally {
        setLoading(false);
      }
    };

    loadActivities();
  }, []);

  const clients = useMemo(
    () =>
      Array.from(
        new Map(
          activities
            .filter((item) => item.client !== null)
            .map((item) => [
              item.client,
              { id: item.client, name: item.client_name || "Unknown" },
            ])
        ).values()
      ),
    [activities]
  );

  const filteredActivities = useMemo(() => {
    return activities.filter((item) => {
      const matchesClient =
        clientFilter === "all" ||
        String(item.client) === clientFilter;

      const matchesAction =
        actionFilter === "all" || item.action === actionFilter;

      const matchesRole =
        roleFilter === "all" || item.actor_role === roleFilter;

      const searchText = search.toLowerCase();

      const matchesSearch =
        !searchText ||
        item.target_id.includes(searchText) ||
        item.actor_name?.toLowerCase().includes(searchText) ||
        item.client_name?.toLowerCase().includes(searchText) ||
        item.description.toLowerCase().includes(searchText);

      return (
        matchesClient &&
        matchesAction &&
        matchesRole &&
        matchesSearch
      );
    });
  }, [activities, clientFilter, actionFilter, roleFilter, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredActivities.length / PAGE_SIZE)
  );

  const paginatedActivities = filteredActivities.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  const summary = {
    total: activities.length,
    approved: activities.filter((a) => a.action === "approve").length,
    declined: activities.filter((a) => a.action === "decline").length,
    published: activities.filter((a) => a.action === "publish").length,
  };

  const openPost = async (activity: PostActivity) => {
    if (!activity.client) return;

    try {
      setPostLoading(true);
      setPostError("");
      setSelectedPost(null);

      const posts = await getAdminPosts(activity.client);
      const post = posts.find(
        (item) => String(item.id) === activity.target_id
      );

      if (!post) {
        setPostError("Post details could not be found.");
        return;
      }

      setSelectedPost(post);
    } catch (err) {
      setPostError(
        err instanceof Error
          ? err.message
          : "Failed to load post details."
      );
    } finally {
      setPostLoading(false);
    }
  };

  const changeFilter = (setter: (value: string) => void, value: string) => {
    setter(value);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-gray-800 dark:text-white">
          Post Activity & Approvals
        </h1>
        <p className="mt-1 text-base text-gray-500">
          Monitor post submissions, updates, approvals, rejections and
          publishing activities across clients.
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Activities", value: summary.total },
          { label: "Approved", value: summary.approved },
          { label: "Declined", value: summary.declined },
          { label: "Published", value: summary.published },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
          >
            <p className="text-base text-gray-500">{card.label}</p>
            <h2 className="mt-2 text-3xl font-semibold text-gray-800 dark:text-white">
              {card.value}
            </h2>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search post, user or client..."
            className="rounded-lg border border-gray-300 px-3 py-2 text-base outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />

          <select
            value={clientFilter}
            onChange={(e) =>
              changeFilter(setClientFilter, e.target.value)
            }
            className="rounded-lg border border-gray-300 px-3 py-2 text-base dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            <option value="all">All Clients</option>
            {clients.map((client) => (
              <option key={client.id} value={String(client.id)}>
                {client.name}
              </option>
            ))}
          </select>

          <select
            value={actionFilter}
            onChange={(e) =>
              changeFilter(setActionFilter, e.target.value)
            }
            className="rounded-lg border border-gray-300 px-3 py-2 text-base dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            <option value="all">All Activities</option>
            <option value="create">Created</option>
            <option value="update">Updated</option>
            <option value="approve">Approved</option>
            <option value="decline">Declined</option>
            <option value="publish">Published</option>
            <option value="delete">Deleted</option>
          </select>

          <select
            value={roleFilter}
            onChange={(e) =>
              changeFilter(setRoleFilter, e.target.value)
            }
            className="rounded-lg border border-gray-300 px-3 py-2 text-base dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            <option value="all">All Users</option>
            <option value="Manager">Managers</option>
            <option value="Client">Clients</option>
          </select>
        </div>
      </div>

      {/* Activity table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-white">
            Activity History
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            {filteredActivities.length} activities found
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-base text-gray-500">
            Loading activities...
          </div>
        ) : error ? (
          <div className="p-10 text-center text-base text-red-600">
            {error}
          </div>
        ) : filteredActivities.length === 0 ? (
          <div className="p-10 text-center text-base text-gray-500">
            No activities found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-base">
              <thead className="bg-gray-50 text-sm uppercase text-gray-500 dark:bg-gray-800">
                <tr>
                  <th className="px-5 py-3">Post</th>
                  <th className="px-5 py-3">Client</th>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Activity</th>
                  <th className="px-5 py-3">Date & Time</th>
                  <th className="px-5 py-3">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {paginatedActivities.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-5 py-4 font-medium text-gray-800 dark:text-white">
                      #{item.target_id}
                    </td>

                    <td className="px-5 py-4 text-gray-600 dark:text-gray-300">
                      {item.client_name || "—"}
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-800 dark:text-white">
                        {item.actor_name || "Unknown"}
                      </p>
                      <p className="text-sm text-gray-500">
                        {item.actor_role}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-sm font-medium ${
                          actionStyles[item.action] ||
                          "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {item.action.replace("_", " ")}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-gray-500">
                      {formatDate(item.created_at)}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        onClick={() => openPost(item)}
                        className="font-medium text-indigo-600 hover:text-indigo-800"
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

        {!loading && !error && filteredActivities.length > 0 && (
          <div className="flex items-center justify-between border-t border-gray-200 px-5 py-4 dark:border-gray-800">
            <p className="text-base text-gray-500">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border px-3 py-1.5 text-base disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700"
              >
                Previous
              </button>
              <button
                disabled={page === totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border px-3 py-1.5 text-base disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* View Post Modal */}
      {(selectedPost || postLoading || postError) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => {
            setSelectedPost(null);
            setPostError("");
          }}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-800 dark:text-white">
                Post Details
              </h2>
              <button
                onClick={() => {
                  setSelectedPost(null);
                  setPostError("");
                }}
                className="text-2xl text-gray-500 hover:text-gray-800"
              >
                ×
              </button>
            </div>

            {postLoading ? (
              <p className="py-8 text-center text-base text-gray-500">
                Loading post...
              </p>
            ) : postError ? (
              <p className="py-8 text-center text-base text-red-600">
                {postError}
              </p>
            ) : selectedPost ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-base">
                  <span className="font-semibold text-gray-800 dark:text-white">
                    Post #{selectedPost.id}
                  </span>
                  <span className="rounded-full bg-gray-100 px-2.5 py-1 text-sm text-gray-700">
                    {selectedPost.status.replace("_", " ")}
                  </span>
                </div>

                <div>
                  <h3 className="mb-2 text-base font-semibold text-gray-700 dark:text-gray-200">
                    Content
                  </h3>
                  <p className="whitespace-pre-wrap rounded-lg bg-gray-50 p-4 text-base leading-7 text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                    {selectedPost.content}
                  </p>
                </div>

                {selectedPost.hashtags && (
                  <div>
                    <h3 className="mb-1 text-base font-semibold text-gray-700 dark:text-gray-200">
                      Hashtags
                    </h3>
                    <p className="text-base text-indigo-600">
                      {selectedPost.hashtags}
                    </p>
                  </div>
                )}

                <div>
                  <h3 className="mb-2 text-base font-semibold text-gray-700 dark:text-gray-200">
                    Platforms
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedPost.platforms.map((platform) => (
                      <span
                        key={platform}
                        className="rounded-full bg-gray-100 px-3 py-1 text-sm capitalize text-gray-700 dark:bg-gray-800 dark:text-gray-200"
                      >
                        {platform}
                      </span>
                    ))}
                  </div>
                </div>

                {selectedPost.media && (
                  <div>
                    <h3 className="mb-2 text-base font-semibold text-gray-700 dark:text-gray-200">
                      Media
                    </h3>
                    {/\.(mp4|webm|mov)(\?.*)?$/i.test(selectedPost.media) ? (
                      <video
                        src={selectedPost.media}
                        controls
                        className="max-h-80 w-full rounded-lg"
                      />
                    ) : (
                      <img
                        src={selectedPost.media}
                        alt={`Post ${selectedPost.id} media`}
                        className="max-h-80 w-full rounded-lg object-contain"
                      />
                    )}
                  </div>
                )}

                {selectedPost.campaign_name && (
                  <div>
                    <h3 className="mb-1 text-base font-semibold text-gray-700 dark:text-gray-200">
                      Campaign
                    </h3>
                    <p className="text-base text-gray-600 dark:text-gray-300">
                      {selectedPost.campaign_name}
                    </p>
                  </div>
                )}

                {selectedPost.decline_reason && (
                  <div className="rounded-lg bg-red-50 p-4 dark:bg-red-950/30">
                    <h3 className="mb-1 text-base font-semibold text-red-700">
                      Decline Reason
                    </h3>
                    <p className="whitespace-pre-wrap text-base text-red-700">
                      {selectedPost.decline_reason}
                    </p>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
