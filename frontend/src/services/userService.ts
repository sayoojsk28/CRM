
const API_URL = "http://127.0.0.1:8000/api";

export interface Workspace {
  id: number;
  name: string;
}

export interface ClientWorkspace {
  id: number;
  agency: number;
  name: string;
  email: string;
  is_active: boolean;
  created_at: string;
  managers: {
    id: number;
    full_name: string;
    username: string;
  }[];
}

export interface ClientWorkspacePayload {
  name: string;
  email: string;
  is_active?: boolean;
}

export interface ManagedUser {
  id: number;
  full_name: string;
  username: string;
  email: string;
  role: "Manager" | "Client";
  clients: Workspace[];
  is_active: boolean;
}

export interface UserPayload {
  full_name: string;
  username: string;
  email: string;
  password?: string;
  role: "Manager" | "Client";
  client_ids: number[];
  is_active: boolean;
}

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem("accessToken");

  if (!token) {
    throw new Error("Please login again.");
  }

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      data.detail ||
      data.full_name?.[0] ||
      data.username?.[0] ||
      data.email?.[0] ||
      data.password?.[0] ||
      data.role?.[0] ||
      data.client_ids?.[0] ||
      "Something went wrong.";

    throw new Error(message);
  }

  return data as T;
}

// Get all users
export async function getUsers(): Promise<ManagedUser[]> {
  const response = await fetch(`${API_URL}/users/`, {
    headers: getAuthHeaders(),
  });

  return handleResponse<ManagedUser[]>(response);
}

// Get available workspaces
export async function getWorkspaces(): Promise<Workspace[]> {
  const response = await fetch(`${API_URL}/clients/`, {
    headers: getAuthHeaders(),
  });

  return handleResponse<Workspace[]>(response);
}

// Create user
export async function createUser(
  payload: UserPayload
): Promise<ManagedUser> {
  const response = await fetch(`${API_URL}/users/`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });

  return handleResponse<ManagedUser>(response);
}

// Update user
export async function updateUser(
  id: number,
  payload: Partial<UserPayload>
): Promise<ManagedUser> {
  const response = await fetch(`${API_URL}/users/${id}/`, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });

  return handleResponse<ManagedUser>(response);
}

export async function deactivateUser(
  id: number
): Promise<{ detail: string }> {
  const response = await fetch(`${API_URL}/users/${id}/`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });

  return handleResponse<{ detail: string }>(response);
}


export async function activateUser(
  id: number
): Promise<ManagedUser> {
  const response = await fetch(`${API_URL}/users/${id}/`, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify({ is_active: true }),
  });

  return handleResponse<ManagedUser>(response);
}

// Get all client workspaces
export async function getClientWorkspaces(): Promise<ClientWorkspace[]> {
  const response = await fetch(`${API_URL}/clients/`, {
    headers: getAuthHeaders(),
  });

  return handleResponse<ClientWorkspace[]>(response);
}

// Create client workspace
export async function createClientWorkspace(
  payload: ClientWorkspacePayload
): Promise<ClientWorkspace> {
  const response = await fetch(`${API_URL}/clients/`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });

  return handleResponse<ClientWorkspace>(response);
}

// Update client workspace
export async function updateClientWorkspace(
  id: number,
  payload: Partial<ClientWorkspacePayload>
): Promise<ClientWorkspace> {
  const response = await fetch(`${API_URL}/clients/${id}/`, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });

  return handleResponse<ClientWorkspace>(response);
}

export interface BrandProfile {
  id: number;
  client: number;
  business_name: string;
  industry: string;
  website: string;
  description: string;
  logo: string | null;
  brand_primary_color: string;
  brand_secondary_color: string;
  target_audience: string;
  target_age_group: string;
  target_location: string;
  business_goals: string;
  preferred_platforms: string[];
  contact_person: string;
  contact_email: string;
  contact_phone: string;
  created_at: string;
  updated_at: string;
}


export interface BrandProfile {
  id: number;
  client: number;
  business_name: string;
  industry: string;
  website: string;
  description: string;
  logo: string | null;
  brand_primary_color: string;
  brand_secondary_color: string;
  target_audience: string;
  target_age_group: string;
  target_location: string;
  business_goals: string;
  preferred_platforms: string[];
  contact_person: string;
  contact_email: string;
  contact_phone: string;
  created_at: string;
  updated_at: string;
}

export interface BrandProfilePayload {
  business_name: string;
  industry: string;
  website: string;
  description: string;
  brand_primary_color: string;
  brand_secondary_color: string;
  target_audience: string;
  target_age_group: string;
  target_location: string;
  business_goals: string;
  preferred_platforms: string[];
  contact_person: string;
  contact_email: string;
  contact_phone: string;
}

export async function getMyWorkspaces(): Promise<ClientWorkspace[]> {
  const response = await fetch(`${API_URL}/my-workspaces/`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<ClientWorkspace[]>(response);
}

export const getWorkspaceClients = async (
  workspaceId: number
): Promise<WorkspaceClient[]> => {
  const response = await fetch(
    `${API_URL}/workspaces/${workspaceId}/clients/`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );

  return handleResponse(response);
};

export async function getBrandProfile(
  clientId: number
): Promise<BrandProfile | null> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/brand-profile/`,
    { headers: getAuthHeaders() }
  );

  if (response.status === 404) return null;
  return handleResponse<BrandProfile>(response);
}

export async function createBrandProfile(
  clientId: number,
  payload: BrandProfilePayload
): Promise<BrandProfile> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/brand-profile/`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    }
  );
  return handleResponse<BrandProfile>(response);
}

export async function updateBrandProfile(
  clientId: number,
  payload: Partial<BrandProfilePayload>
): Promise<BrandProfile> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/brand-profile/`,
    {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    }
  );
  return handleResponse<BrandProfile>(response);
}


// Social Media Accounts

export interface SocialMediaAccount {
  id: number;
  client: number;
  manager: number;
  platform: "instagram" | "facebook";
  account_name: string;
  username: string;
  profile_url: string;
  account_id: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  client_name: string;
  manager_name: string;
}

export interface SocialMediaAccountPayload {
  platform: "instagram" | "facebook";
  account_name: string;
  username: string;
  profile_url: string;
  account_id: string;
  is_active: boolean;
}

// Get manager's social media accounts for a workspace
export async function getSocialMediaAccounts(
  clientId: number
): Promise<SocialMediaAccount[]> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/social-accounts/`,
    {
      headers: getAuthHeaders(),
    }
  );

  return handleResponse<SocialMediaAccount[]>(response);
}

// Create social media account
export async function createSocialMediaAccount(
  clientId: number,
  payload: SocialMediaAccountPayload
): Promise<SocialMediaAccount> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/social-accounts/`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    }
  );

  return handleResponse<SocialMediaAccount>(response);
}

// Update social media account
export async function updateSocialMediaAccount(
  clientId: number,
  accountId: number,
  payload: Partial<SocialMediaAccountPayload>
): Promise<SocialMediaAccount> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/social-accounts/${accountId}/`,
    {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    }
  );

  return handleResponse<SocialMediaAccount>(response);
}

// Delete social media account
export async function deleteSocialMediaAccount(
  clientId: number,
  accountId: number
): Promise<void> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/social-accounts/${accountId}/`,
    {
      method: "DELETE",
      headers: getAuthHeaders(),
    }
  );

  if (!response.ok) {
    await handleResponse<unknown>(response);
  }
}

// Get all active social media accounts for Admin
export async function getAdminSocialMediaAccounts(): Promise<SocialMediaAccount[]> {
  const response = await fetch(
    `${API_URL}/admin/social-accounts/`,
    {
      headers: getAuthHeaders(),
    }
  );

  return handleResponse<SocialMediaAccount[]>(response);
}
// Post Management

export interface Post {
  id: number;
  client: number;
  manager: number;
  workspace_client: number;
  campaign?: number | null;
  campaign_name?: string | null;
  social_accounts: number[];
  content: string;
  hashtags: string;
  media: string | null;
  platforms: ("instagram" | "facebook")[];
  status:
  | "draft"
  | "pending_approval"
  | "approved"
  | "declined"
  | "published";
  decline_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface PostPayload {
  workspace_client: number;
  social_accounts: number[];
  content: string;
  hashtags: string;
  media?: File | null;
  platforms: ("instagram" | "facebook")[];
  status: "draft" | "pending_approval" | "approved" | "declined";
}

// Multipart headers for image/video uploads
function getMultipartHeaders(): HeadersInit {
  const token = localStorage.getItem("accessToken");

  if (!token) {
    throw new Error("Please login again.");
  }

  return {
    Authorization: `Bearer ${token}`,
  };
}

function createPostFormData(payload: Partial<PostPayload>): FormData {
  const formData = new FormData();
  if (payload.workspace_client !== undefined) {
  formData.append(
    "workspace_client",
    String(payload.workspace_client)
  );
}

  if (payload.social_accounts !== undefined) {
    payload.social_accounts.forEach((id) => {
      formData.append("social_accounts", String(id));
    });
  }

  if (payload.content !== undefined) {
    formData.append("content", payload.content);
  }

  if (payload.hashtags !== undefined) {
    formData.append("hashtags", payload.hashtags);
  }

  if (payload.media instanceof File) {
    formData.append("media", payload.media);
  }

  if (payload.platforms !== undefined) {
    payload.platforms.forEach((platform) => {
      formData.append("platforms", platform);
    });
  }

  if (payload.status !== undefined) {
    formData.append("status", payload.status);
  }

  return formData;
}

// Get all posts for a workspace
export async function getPosts(clientId: number): Promise<Post[]> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/posts/`,
    { headers: getAuthHeaders() }
  );

  return handleResponse<Post[]>(response);
}

export async function getAdminPosts(clientId: number): Promise<Post[]> {
  const response = await fetch(
    `${API_URL}/admin/clients/${clientId}/posts/`,
    {
      headers: getAuthHeaders(),
    }
  );

  return handleResponse<Post[]>(response);
}

export interface PostActivity {
  id: number;
  actor: number | null;
  actor_name: string;
  actor_role: string;
  client: number | null;
  client_name: string | null;
  action: string;
  target_type: string;
  target_id: string;
  description: string;
  metadata: Record<string, any>;
  created_at: string;
}

export async function getAdminPostActivity(): Promise<{
  count: number;
  next: string | null;
  previous: string | null;
  results: PostActivity[];
}> {
  const response = await fetch(
    `${API_URL}/admin/post-activity/`,
    { headers: getAuthHeaders() }
  );

  return handleResponse(response);
}
// Create post
export async function createPost(
  clientId: number,
  payload: PostPayload
): Promise<Post> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/posts/`,
    {
      method: "POST",
      headers: getMultipartHeaders(),
      body: createPostFormData(payload),
    }
  );

  return handleResponse<Post>(response);
}

// Update post
export async function updatePost(
  clientId: number,
  postId: number,
  payload: Partial<PostPayload>
): Promise<Post> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/posts/${postId}/`,
    {
      method: "PATCH",
      headers: getMultipartHeaders(),
      body: createPostFormData(payload),
    }
  );

  return handleResponse<Post>(response);
}

// Delete post
export async function deletePost(
  clientId: number,
  postId: number
): Promise<void> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/posts/${postId}/`,
    {
      method: "DELETE",
      headers: getAuthHeaders(),
    }
  );

  if (!response.ok) {
    await handleResponse<unknown>(response);
  }
}

export async function publishPost(
  clientId: number,
  postId: number
): Promise<unknown> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/posts/${postId}/publish/`,
    {
      method: "POST",
      headers: getAuthHeaders(),
    }
  );

  return handleResponse<unknown>(response);
}

// Client Post Approval

export async function getClientPendingPosts(): Promise<Post[]> {
  const response = await fetch(`${API_URL}/client/posts/`, {
    headers: getAuthHeaders(),
  });

  return handleResponse<Post[]>(response);
}

export async function getClientApprovedPosts(): Promise<Post[]> {
  const response = await fetch(`${API_URL}/client/approved-posts/`, {
    headers: getAuthHeaders(),
  });

  return handleResponse<Post[]>(response);
}

export async function approveClientPost(postId: number): Promise<{
  detail: string;
  post_id: number;
  status: string;
}> {
  const response = await fetch(
    `${API_URL}/client/posts/${postId}/approve/`,
    {
      method: "POST",
      headers: getAuthHeaders(),
    }
  );

  return handleResponse(response);
}

export async function declineClientPost(
  postId: number,
  reason: string
): Promise<{
  detail: string;
  post_id: number;
  status: string;
  decline_reason: string;
}> {
  const response = await fetch(
    `${API_URL}/client/posts/${postId}/decline/`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ reason }),
    }
  );

  return handleResponse(response);
}


// Campaign Management

export interface Campaign {
  id: number;
  client: number;
  manager: number;
  name: string;
  description: string;
  objective: string;
  start_date: string;
  end_date: string;
  status: "draft" | "planned" | "active" | "completed" | "cancelled";
  created_at: string;
  updated_at: string;
}

export interface CampaignPayload {
  name: string;
  description: string;
  objective: string;
  start_date: string;
  end_date: string;
  status: "draft" | "planned" | "active" | "completed" | "cancelled";
}

// Get campaigns for a workspace
export async function getCampaigns(
  clientId: number
): Promise<Campaign[]> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/campaigns/`,
    { headers: getAuthHeaders() }
  );

  return handleResponse<Campaign[]>(response);
}

// Get campaign details
export async function getCampaign(
  clientId: number,
  campaignId: number
): Promise<Campaign> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/campaigns/${campaignId}/`,
    { headers: getAuthHeaders() }
  );

  return handleResponse<Campaign>(response);
}

// Create campaign
export async function createCampaign(
  clientId: number,
  payload: CampaignPayload
): Promise<Campaign> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/campaigns/`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    }
  );

  return handleResponse<Campaign>(response);
}

// Update campaign
export async function updateCampaign(
  clientId: number,
  campaignId: number,
  payload: Partial<CampaignPayload>
): Promise<Campaign> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/campaigns/${campaignId}/`,
    {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    }
  );

  return handleResponse<Campaign>(response);
}

// Delete campaign
export async function deleteCampaign(
  clientId: number,
  campaignId: number
): Promise<void> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/campaigns/${campaignId}/`,
    {
      method: "DELETE",
      headers: getAuthHeaders(),
    }
  );

  if (!response.ok) {
    await handleResponse<unknown>(response);
  }
}


export interface CampaignPost extends Post {
  campaign: number;
}

export async function getCampaignPosts(
  clientId: number,
  campaignId: number
): Promise<CampaignPost[]> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/campaigns/${campaignId}/`,
    { headers: getAuthHeaders() }
  );

  const data = await handleResponse<Campaign & { posts: CampaignPost[] }>(response);
  return data.posts;
}

export async function createCampaignPost(
  clientId: number,
  campaignId: number,
  payload: PostPayload
): Promise<CampaignPost> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/campaigns/${campaignId}/posts/`,
    {
      method: "POST",
      headers: getMultipartHeaders(),
      body: createPostFormData(payload),
    }
  );

  return handleResponse<CampaignPost>(response);
}

export async function updateCampaignPost(
  clientId: number,
  campaignId: number,
  postId: number,
  payload: Partial<PostPayload>
): Promise<CampaignPost> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/campaigns/${campaignId}/posts/${postId}/`,
    {
      method: "PATCH",
      headers: getMultipartHeaders(),
      body: createPostFormData(payload),
    }
  );

  return handleResponse<CampaignPost>(response);
}

export async function deleteCampaignPost(
  clientId: number,
  campaignId: number,
  postId: number
): Promise<void> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/campaigns/${campaignId}/posts/${postId}/`,
    {
      method: "DELETE",
      headers: getAuthHeaders(),
    }
  );

  if (!response.ok) {
    await handleResponse<unknown>(response);
  }
}


// Content Planning

export interface ContentPlan {
  id: number;
  client: number;
  manager: number;
  campaign: number | null;
  title: string;
  brief: string;
  content: string;
  hashtags: string;
  media: string | null;
  platforms: ("instagram" | "facebook")[];
  planned_date: string | null;
  status: "idea" | "planned" | "in_progress" | "ready";
  created_at: string;
  updated_at: string;
}

export interface ContentPlanPayload {
  campaign?: number | null;
  title: string;
  brief?: string;
  content?: string;
  hashtags?: string;
  media?: File | null;
  platforms: ("instagram" | "facebook")[];
  planned_date?: string | null;
  status?: "idea" | "planned" | "in_progress" | "ready";
}

function createContentPlanFormData(
  payload: Partial<ContentPlanPayload>
): FormData {
  const formData = new FormData();

  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined) return;

    if (key === "platforms" && Array.isArray(value)) {
      value.forEach((platform) => formData.append("platforms", platform));
    } else if (key === "media" && value instanceof File) {
      formData.append("media", value);
    } else if (value !== null) {
      formData.append(key, String(value));
    } else {
      formData.append(key, "");
    }
  });

  return formData;
}

export async function getContentPlans(
  clientId: number
): Promise<ContentPlan[]> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/content-plans/`,
    { headers: getAuthHeaders() }
  );

  return handleResponse<ContentPlan[]>(response);
}

export async function createContentPlan(
  clientId: number,
  payload: ContentPlanPayload
): Promise<ContentPlan> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/content-plans/`,
    {
      method: "POST",
      headers: getMultipartHeaders(),
      body: createContentPlanFormData(payload),
    }
  );

  return handleResponse<ContentPlan>(response);
}

export async function updateContentPlan(
  clientId: number,
  planId: number,
  payload: Partial<ContentPlanPayload>
): Promise<ContentPlan> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/content-plans/${planId}/`,
    {
      method: "PATCH",
      headers: getMultipartHeaders(),
      body: createContentPlanFormData(payload),
    }
  );

  return handleResponse<ContentPlan>(response);
}

export async function deleteContentPlan(
  clientId: number,
  planId: number
): Promise<void> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/content-plans/${planId}/`,
    {
      method: "DELETE",
      headers: getAuthHeaders(),
    }
  );

  if (!response.ok) {
    await handleResponse<unknown>(response);
  }
}

export interface WorkspaceClient {
  id: number;
  workspace: number;
  name: string;
  email: string;
  is_active: boolean;
  created_at: string;
}

// Notifications

export interface Notification {
  id: number;
  workspace_client: number;
  post: number;
  notification_type:
  | "post_submitted"
  | "post_approved"
  | "post_declined";
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export async function getNotifications(): Promise<Notification[]> {
  const response = await fetch(`${API_URL}/notifications/`, {
    headers: getAuthHeaders(),
  });

  return handleResponse<Notification[]>(response);
}

export async function markNotificationAsRead(
  notificationId: number
): Promise<void> {
  const response = await fetch(
    `${API_URL}/notifications/${notificationId}/read/`,
    {
      method: "PATCH",
      headers: getAuthHeaders(),
    }
  );

  await handleResponse<unknown>(response);
}

export async function markAllNotificationsAsRead(): Promise<void> {
  const response = await fetch(`${API_URL}/notifications/read-all/`, {
    method: "PATCH",
    headers: getAuthHeaders(),
  });

  await handleResponse<unknown>(response);
}


export interface MetaPage {
  id: string;
  name: string;
  instagram_account: {
    id: string;
  } | null;
}

interface MetaConnectResponse {
  authorization_url: string;
}

interface MetaPagesResponse {
  pages: MetaPage[];
}

interface MetaPageSelectionResponse {
  detail: string;
}

// Start Meta OAuth connection
export async function startMetaConnection(
  clientId: number
): Promise<MetaConnectResponse> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/social/meta/connect/`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );

  return handleResponse<MetaConnectResponse>(response);
}

// Get available Facebook Pages after OAuth callback
export async function getMetaPages(
  clientId: number
): Promise<MetaPage[]> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/social/meta/select-page/`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );

  const data = await handleResponse<MetaPagesResponse>(response);
  return data.pages;
}

// Save selected Facebook Page and linked Instagram account
export async function selectMetaPage(
  clientId: number,
  pageId: string
): Promise<MetaPageSelectionResponse> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/social/meta/select-page/`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ page_id: pageId }),
    }
  );

  return handleResponse<MetaPageSelectionResponse>(response);
}


export interface AuditLog {
  id: number;
  actor: number | null;
  actor_name: string;
  actor_role: string;
  client: number | null;
  client_name: string | null;
  action: string;
  target_type: string;
  target_id: string;
  description: string;
  metadata: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}

export interface AuditLogResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: AuditLog[];
}

export async function getAuditLogs(
  page: number = 1
): Promise<AuditLogResponse> {
  const response = await fetch(
    `${API_URL}/audit-logs/?page=${page}`,
    {
      headers: getAuthHeaders(),
    }
  );

  return handleResponse<AuditLogResponse>(response);
}

export async function getManagerAuditLogs(
  page: number = 1
): Promise<AuditLogResponse> {
  const response = await fetch(
    `${API_URL}/manager/audit-logs/?page=${page}`,
    {
      headers: getAuthHeaders(),
    }
  );

  return handleResponse<AuditLogResponse>(response);
}

export async function getClientCampaignPosts(
  clientId: number,
  campaignId: number
): Promise<Post[]> {
  const response = await fetch(
    `${API_URL}/clients/${clientId}/campaigns/${campaignId}/posts/`,
    { headers: getAuthHeaders() }
  );

  return handleResponse<Post[]>(response);
}