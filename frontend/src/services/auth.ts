
const API_URL = "http://127.0.0.1:8000/api";

export interface LoginResponse {
  access: string;
  refresh: string;
  user: {
    id: number;
    username: string;
    role: string;
    agency_id: number;
    agency_name: string;
    client_id: number | null;
  };
}

export async function loginUser(
  username: string,
  password: string
): Promise<LoginResponse> {
  const response = await fetch(`${API_URL}/login/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ username, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.detail ||
      data.username?.[0] ||
      "Login failed. Please check your credentials."
    );
  }

  return data as LoginResponse;
}

export async function logoutUser(accessToken: string): Promise<void> {
  const response = await fetch(`${API_URL}/logout/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    throw new Error("Logout failed.");
  }
}


export async function changePassword(
  accessToken: string,
  oldPassword: string,
  newPassword: string,
  confirmPassword: string
): Promise<void> {
  const response = await fetch(`${API_URL}/change-password/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      old_password: oldPassword,
      new_password: newPassword,
      confirm_password: confirmPassword,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    const errorMessage =
      data.old_password?.[0] ||
      data.new_password?.[0] ||
      data.confirm_password?.[0] ||
      data.detail ||
      "Password change failed.";

    throw new Error(errorMessage);
  }
}

