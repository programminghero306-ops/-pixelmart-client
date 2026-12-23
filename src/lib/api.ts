import { authClient } from "./auth-client";

type ApiFetchOptions = RequestInit & {
  json?: unknown;
};

export async function getAuthToken(): Promise<string | null> {
  try {
    const { data, error } = await authClient.$fetch<{ token: string }>("/token", {
      method: "GET",
    });
    if (error || !data?.token) return null;
    return data.token;
  } catch (err) {
    console.error("Failed to get auth token:", err);
    return null;
  }
}

export async function apiFetch(endpoint: string, options: ApiFetchOptions = {}) {
  const token = await getAuthToken();

  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const body =
    options.json !== undefined ? JSON.stringify(options.json) : options.body;

  if (!headers.has("Content-Type") && !(body instanceof FormData) && body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  const baseUrl = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
  const url = endpoint.startsWith("http") ? endpoint : `${baseUrl}${endpoint}`;

  const { json: _json, ...rest } = options;

  return fetch(url, {
    ...rest,
    body,
    headers,
  });
}
