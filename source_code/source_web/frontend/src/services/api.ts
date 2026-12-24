/**
 * Central HTTP client for the CineMatch Python FastAPI backend.
 *
 * VITE_API_BASE_URL selects the API endpoint. An empty value enables mock data.
 */

export const API_BASE_URL: string = (import.meta.env["VITE_API_BASE_URL"] ?? "").replace(/\/$/, "");

export const USE_MOCK = API_BASE_URL === "";

export const QUICK_ONBOARDING_SUPPORTED = !USE_MOCK && import.meta.env["VITE_QUICK_ONBOARDING"] === "true";
export const SESSION_DEMO_SUPPORTED = !USE_MOCK && import.meta.env["VITE_SESSION_DEMO"] === "true";

/** Backend accepts dated view events with an explicit watched percentage. */
export const VIEWING_HISTORY_SUPPORTED =
  USE_MOCK || import.meta.env["VITE_VIEWING_HISTORY"] === "true";

/**
 * Genre onboarding is enabled by VITE_GENRE_PREFERENCES.
 * It uses /users/me/preferences and the genres filter on /movies/popular.
 */
export const GENRE_PREFERENCES_SUPPORTED: boolean =
  USE_MOCK || import.meta.env["VITE_GENRE_PREFERENCES"] === "true";

const TOKEN_KEY = "cinematch.token";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

export const tokenStorage = {
  get(): string | null {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(TOKEN_KEY);
  },
  set(token: string) {
    window.localStorage.setItem(TOKEN_KEY, token);
  },
  clear() {
    window.localStorage.removeItem(TOKEN_KEY);
  },
};

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  auth?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, query, auth = false } = options;

  const url = new URL(`${API_BASE_URL}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
    }
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const token = tokenStorage.get();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : null,
    });
  } catch {
    throw new ApiError("We couldn't reach CineMatch. Please check your connection.", 0);
  }

  if (!response.ok) {
    let message = "Something went wrong. Please try again.";
    try {
      const data = (await response.json()) as { detail?: unknown };
      if (typeof data.detail === "string") message = data.detail;
    } catch {
      /* ignore non-JSON errors */
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** Small artificial delay so mock mode shows the same loading states as the real API. */
export const mockDelay = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}
