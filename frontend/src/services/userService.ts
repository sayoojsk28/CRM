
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
