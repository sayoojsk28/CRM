
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router";

import {
  getMyWorkspaces,
  getWorkspaceClients,
  getSocialMediaAccounts,
  getPosts,
  getCampaignPosts,
  createPost,
  updatePost,
  createCampaignPost,
  updateCampaignPost,
  type ClientWorkspace,
  type WorkspaceClient,
  type SocialMediaAccount,
  type Post,
  type PostPayload,
} from "@/services/userService";

type Platform = "instagram" | "facebook";

export default function CreatePost() {
  const navigate = useNavigate();
  const { clientId, postId } = useParams();
  const [searchParams] = useSearchParams();

  const campaignId = searchParams.get("campaign");
  const isCampaignPost = Boolean(campaignId);
  const isEditMode = Boolean(postId);

  const [workspaces, setWorkspaces] = useState<ClientWorkspace[]>([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState("");

  const [workspaceClients, setWorkspaceClients] = useState<WorkspaceClient[]>([]);
  const [selectedWorkspaceClient, setSelectedWorkspaceClient] = useState("");

  const [socialAccounts, setSocialAccounts] = useState<SocialMediaAccount[]>([]);
  const [selectedAccounts, setSelectedAccounts] = useState<number[]>([]);

  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [content, setContent] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [media, setMedia] = useState<File | null>(null);
  const [existingPost, setExistingPost] = useState<Post | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadingWorkspaceClients, setLoadingWorkspaceClients] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [status, setStatus] = useState<
    "draft" | "pending_approval" | "approved" | "declined" 
  >("draft");

  // Load manager workspaces
  useEffect(() => {
    async function loadWorkspaces() {
      try {
        setLoading(true);
        const data = await getMyWorkspaces();

        setWorkspaces(data);

        if (clientId) {
          const workspaceExists = data.some(
            (workspace) => workspace.id === Number(clientId)
          );

          if (!workspaceExists) {
            throw new Error("You do not have access to this workspace.");
          }

          setSelectedWorkspace(clientId);
        } else if (data.length > 0) {
          setSelectedWorkspace(String(data[0].id));
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load workspaces."
        );
      } finally {
        setLoading(false);
      }
    }

    loadWorkspaces();
  }, [clientId]);

  // Load Workspace Clients whenever workspace changes
  useEffect(() => {
    async function loadWorkspaceClients() {
      if (!selectedWorkspace) {
        setWorkspaceClients([]);
        setSelectedWorkspaceClient("");
        return;
      }

      try {
        setLoadingWorkspaceClients(true);
        setWorkspaceClients([]);
        setSelectedWorkspaceClient("");

        const data = await getWorkspaceClients(Number(selectedWorkspace));
        setWorkspaceClients(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load workspace clients."
        );
      } finally {
        setLoadingWorkspaceClients(false);
      }
    }

    loadWorkspaceClients();
  }, [selectedWorkspace]);

  // Set existing post's Workspace Client after clients are loaded
  useEffect(() => {
    if (!isEditMode || !existingPost || workspaceClients.length === 0) {
      return;
    }

    const existingClient = workspaceClients.find(
      (client) => client.id === existingPost.workspace_client
    );

    if (existingClient) {
      setSelectedWorkspaceClient(String(existingClient.id));
    }
  }, [isEditMode, existingPost, workspaceClients]);

  // Load social accounts whenever workspace changes
  useEffect(() => {
    async function loadAccounts() {
      if (!selectedWorkspace) {
        setSocialAccounts([]);
        return;
      }

      try {
        const data = await getSocialMediaAccounts(Number(selectedWorkspace));
        setSocialAccounts(data.filter((account) => account.is_active));
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load social media accounts."
        );
      }
    }

    loadAccounts();
  }, [selectedWorkspace]);

  // Load existing post in edit mode
  useEffect(() => {
    async function loadPost() {
      if (!isEditMode || !clientId || !postId) return;

      try {
        setLoading(true);

        const posts = isCampaignPost
          ? await getCampaignPosts(Number(clientId), Number(campaignId))
          : await getPosts(Number(clientId));

        const post = posts.find((item) => item.id === Number(postId));

        if (!post) {
          throw new Error("Post not found.");
        }

        setExistingPost(post);
        setContent(post.content);
        setHashtags(post.hashtags);
        setPlatforms(post.platforms);
        setSelectedAccounts(post.social_accounts);
        setSelectedWorkspaceClient(String(post.workspace_client));
        if (
            post.status === "draft" ||
            post.status === "pending_approval" ||
            post.status === "approved" ||
            post.status === "declined"
        ) {
            setStatus(post.status);
          }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load post."
        );
      } finally {
        setLoading(false);
      }
    }

    loadPost();
  }, [clientId, postId, isEditMode, isCampaignPost, campaignId]);

  const availableAccounts = useMemo(() => {
    if (platforms.length === 0) return socialAccounts;

    return socialAccounts.filter((account) =>
      platforms.includes(account.platform as Platform)
    );
  }, [socialAccounts, platforms]);

  function handlePlatformChange(platform: Platform) {
    setPlatforms((current) => {
      const updated = current.includes(platform)
        ? current.filter((item) => item !== platform)
        : [...current, platform];

      setSelectedAccounts((accountIds) =>
        accountIds.filter((id) => {
          const account = socialAccounts.find((item) => item.id === id);
          return account
            ? updated.includes(account.platform as Platform)
            : false;
        })
      );

      return updated;
    });
  }

  function handleAccountChange(accountId: number) {
    setSelectedAccounts((current) =>
      current.includes(accountId)
        ? current.filter((id) => id !== accountId)
        : [...current, accountId]
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedWorkspace) {
      setError("Please select a workspace.");
      return;
    }

    if (!selectedWorkspaceClient) {
      setError("Please select a workspace client.");
      return;
    }

    if (platforms.length === 0) {
      setError("Please select at least one platform.");
      return;
    }

    if (selectedAccounts.length === 0) {
      setError("Please select at least one social media account.");
      return;
    }

    if (!content.trim()) {
      setError("Please enter the post caption.");
      return;
    }

    const payload: PostPayload = {
      workspace_client: Number(selectedWorkspaceClient),
      social_accounts: selectedAccounts,
      content: content.trim(),
      hashtags: hashtags.trim(),
      platforms,
      status: isEditMode ? status : "draft",
      ...(media ? { media } : {}),
    };

    try {
      setSubmitting(true);

      if (isEditMode && postId) {
        if (isCampaignPost && campaignId) {
          await updateCampaignPost(
            Number(selectedWorkspace),
            Number(campaignId),
            Number(postId),
            payload
          );
        } else {
          await updatePost(
            Number(selectedWorkspace),
            Number(postId),
            payload
          );
        }

        setSuccess("Post updated successfully.");
      } else {
        if (isCampaignPost && campaignId) {
          await createCampaignPost(
            Number(selectedWorkspace),
            Number(campaignId),
            payload
          );
        } else {
          await createPost(Number(selectedWorkspace), payload);
        }

        setSuccess("Post created successfully.");
      }

      if (isCampaignPost && campaignId) {
        navigate(`/manager/campaigns/${campaignId}`, {
          state: { clientId: Number(selectedWorkspace) },
        });
      } else {
        navigate("/manager/posts");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save post."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className="p-6 text-lg">Loading...</div>;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-gray-800 dark:text-white">
          {isEditMode ? "Edit Post" : "Create Post"}
        </h1>
        <p className="mt-2 text-base text-gray-500">
          {isCampaignPost
            ? "Create and manage posts for this campaign."
            : "Create and manage social media content for your workspace."}
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-base text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-base text-green-700">
          {success}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]"
      >
        {/* Workspace */}
        <div>
          <label className="mb-2 block text-base font-medium text-gray-700 dark:text-gray-300">
            Workspace
          </label>

          <select
            value={selectedWorkspace}
            onChange={(event) => {
              setSelectedWorkspace(event.target.value);
              setSelectedAccounts([]);
            }}
            disabled={isEditMode || isCampaignPost}
            className="w-full rounded-lg border border-gray-300 bg-transparent px-4 py-3 text-base dark:border-gray-700"
          >
            <option value="">Select workspace</option>
            {workspaces.map((workspace: ClientWorkspace) => (
              <option key={workspace.id} value={workspace.id}>
                {workspace.name}
              </option>
            ))}
          </select>
        </div>

        {/* Workspace Client */}
        <div>
          <label className="mb-2 block text-base font-medium text-gray-700 dark:text-gray-300">
            Workspace Client
          </label>

          <select
            value={selectedWorkspaceClient}
            onChange={(event) =>
              setSelectedWorkspaceClient(event.target.value)
            }
            disabled={
              !selectedWorkspace ||
              loadingWorkspaceClients ||
              workspaceClients.length === 0
            }
            className="w-full rounded-lg border border-gray-300 bg-transparent px-4 py-3 text-base dark:border-gray-700"
          >
            <option value="">
              {loadingWorkspaceClients
                ? "Loading clients..."
                : !selectedWorkspace
                  ? "Select a workspace first"
                  : workspaceClients.length === 0
                    ? "No active clients in this workspace"
                    : "Select client"}
            </option>

            {workspaceClients.map((workspaceClient) => (
              <option
                key={workspaceClient.id}
                value={workspaceClient.id}
              >
                {workspaceClient.name} ({workspaceClient.email})
              </option>
            ))}
          </select>
        </div>

        {/* Platforms */}
        <div>
          <label className="mb-3 block text-base font-medium text-gray-700 dark:text-gray-300">
            Platforms
          </label>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-base">
              <input
                type="checkbox"
                checked={platforms.includes("instagram")}
                onChange={() => handlePlatformChange("instagram")}
                className="h-5 w-5"
              />
              Instagram
            </label>

            <label className="flex items-center gap-2 text-base">
              <input
                type="checkbox"
                checked={platforms.includes("facebook")}
                onChange={() => handlePlatformChange("facebook")}
                className="h-5 w-5"
              />
              Facebook
            </label>
          </div>
        </div>

        {/* Social Accounts */}
        <div>
          <label className="mb-2 block text-base font-medium text-gray-700 dark:text-gray-300">
            Social Media Accounts
          </label>

          {availableAccounts.length === 0 ? (
            <p className="text-base text-gray-500">
              No active accounts available for the selected platforms.
            </p>
          ) : (
            <div className="space-y-3 rounded-lg border border-gray-200 p-4 dark:border-gray-700">
              {availableAccounts.map((account) => (
                <label
                  key={account.id}
                  className="flex items-center gap-3 text-base"
                >
                  <input
                    type="checkbox"
                    checked={selectedAccounts.includes(account.id)}
                    onChange={() => handleAccountChange(account.id)}
                    className="h-5 w-5"
                  />
                  <span>
                    {account.account_name} ({account.platform})
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Caption */}
        <div>
          <label className="mb-2 block text-base font-medium text-gray-700 dark:text-gray-300">
            Caption / Content
          </label>

          <textarea
            rows={6}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Write your post caption..."
            className="w-full rounded-lg border border-gray-300 bg-transparent px-4 py-3 text-base dark:border-gray-700"
          />
        </div>

        {/* Hashtags */}
        <div>
          <label className="mb-2 block text-base font-medium text-gray-700 dark:text-gray-300">
            Hashtags
          </label>

          <textarea
            rows={2}
            value={hashtags}
            onChange={(event) => setHashtags(event.target.value)}
            placeholder="#BrandName #NewCollection"
            className="w-full rounded-lg border border-gray-300 bg-transparent px-4 py-3 text-base dark:border-gray-700"
          />
        </div>

        {/* Media Upload */}
        <div>
          <label className="mb-3 block text-base font-medium text-gray-700 dark:text-gray-300">
            Upload Image / Video
          </label>

          <div className="rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 p-5 dark:border-gray-700 dark:bg-white/[0.02]">
            <div className="flex flex-col items-center justify-center gap-3 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-500 dark:bg-brand-500/10">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 16V4" />
                  <path d="m7 9 5-5 5 5" />
                  <path d="M20 16.5v2A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5v-2" />
                </svg>
              </div>

              <div>
                <p className="text-base font-semibold text-gray-800 dark:text-white">
                  Choose an image or video
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  JPG, JPEG, PNG, WEBP, MP4 or MOV
                </p>
              </div>

              <label className="cursor-pointer rounded-lg bg-brand-500 px-6 py-3 text-base font-semibold text-white transition hover:bg-brand-600">
                Choose Media
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.mp4,.mov"
                  onChange={(event) =>
                    setMedia(event.target.files?.[0] ?? null)
                  }
                  className="hidden"
                />
              </label>

              {media && (
                <div className="mt-2 flex w-full max-w-md items-center gap-3 rounded-lg border border-green-200 bg-green-50 p-3 text-left dark:border-green-900 dark:bg-green-500/10">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-100 text-green-700">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <path d="M14 2v6h6" />
                      <path d="m9 15 2 2 4-4" />
                    </svg>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-green-800 dark:text-green-400">
                      Media selected
                    </p>
                    <p className="truncate text-sm text-green-700 dark:text-green-300">
                      {media.name}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setMedia(null)}
                    className="shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-100"
                  >
                    Remove
                  </button>
                </div>
              )}

              {!media && existingPost?.media && (
                <p className="mt-2 text-sm text-gray-500">
                  Existing media will be retained unless you upload a new file.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Status */}
        <div>
          <label className="mb-2 block text-base font-medium text-gray-700 dark:text-gray-300">
            Status
          </label>

          <select
            value={status}
            onChange={(event) =>
  setStatus(
    event.target.value as
      | "draft"
      | "pending_approval"
      | "approved"
      | "declined"
  )
}
            disabled={!isEditMode}
            className="w-full rounded-lg border border-gray-300 bg-transparent px-4 py-3 text-base dark:border-gray-700"
          >
            <option value="draft">Draft</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="approved">Approved</option>
          </select>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap justify-end gap-3 border-t border-gray-200 pt-5 dark:border-gray-700">
          <button
            type="button"
            onClick={() => {
              if (isCampaignPost && campaignId) {
                navigate(`/manager/campaigns/${campaignId}`, {
                  state: { clientId: Number(selectedWorkspace) },
                });
              } else {
                navigate("/manager/posts");
              }
            }}
            className="rounded-lg border border-gray-300 px-6 py-3 text-base font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={submitting || loadingWorkspaceClients}
            className="rounded-lg bg-brand-500 px-6 py-3 text-base font-medium text-white hover:bg-brand-600 disabled:opacity-50"
          >
            {submitting
              ? "Saving..."
              : isEditMode
                ? "Update Post"
                : "Create Post"}
          </button>
        </div>
      </form>
    </div>
  );
}
