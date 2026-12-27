import { disconnectSocket } from "./socket";
import { getSupabaseClient, isSupabaseConfigured } from "./supabase";

export interface BackendUser {
  id: number;
  username: string;
  email: string;
  first_name: string;
  avatar_url: string | null;
  supabase_id: string | null;
}

export interface AuthSession {
  userId: number;
  username: string;
  email: string;
  firstName: string;
  avatarUrl: string | null;
  supabaseId: string | null;
  studioSlug: string;
  role: string;
  authenticatedAt: string;
}

const SESSION_STORAGE_KEY = "flivix_press_session";
const SESSION_COOKIE_NAME = "flivix_press_auth";

function toAuthSession(user: BackendUser): AuthSession {
  const displayName =
    user.first_name?.trim() ||
    user.username?.trim() ||
    user.email?.split("@")[0] ||
    "Creator";
  const slugBase = displayName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "studio";

  return {
    userId: user.id,
    username: displayName,
    email: user.email || "",
    firstName: user.first_name || "",
    avatarUrl: user.avatar_url || null,
    supabaseId: user.supabase_id || null,
    studioSlug: `/${slugBase}-press-studio`,
    role: "Creator & Editor-in-Chief",
    authenticatedAt: new Date().toISOString(),
  };
}

function saveCachedSession(session: AuthSession): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  document.cookie = `${SESSION_COOKIE_NAME}=1; path=/; max-age=604800; SameSite=Lax`;
}

export function clearCachedSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(SESSION_STORAGE_KEY);
  document.cookie = `${SESSION_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
}

export function getSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed || typeof parsed.userId !== "number" || !parsed.username) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getAccessToken(): Promise<string | null> {
  if (typeof window === "undefined" || !isSupabaseConfigured()) {
    return null;
  }

  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.access_token) {
      return null;
    }
    return data.session.access_token;
  } catch {
    return null;
  }
}

export async function authFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const token = await getAccessToken();
  if (!token) {
    return new Response(
      JSON.stringify({
        detail: "Authentication required. Please sign in to continue.",
      }),
      {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(input, {
    ...init,
    headers,
  });

  if (response.status === 401) {
    clearCachedSession();
  }

  return response;
}

export async function syncBackendUser(
  accessToken?: string
): Promise<
  { ok: true; session: AuthSession } | { ok: false; error: string }
> {
  const token = accessToken || (await getAccessToken());
  if (!token) {
    return { ok: false, error: "No active Supabase session token found." };
  }

  try {
    const res = await fetch("/api/auth/sync/", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    const data = (await res.json().catch(() => null)) as
      | (BackendUser & { detail?: string; error?: string })
      | null;

    if (!res.ok || !data || typeof data.id !== "number") {
      return {
        ok: false,
        error:
          data?.detail ||
          data?.error ||
          `Failed to sync creator profile (HTTP ${res.status}).`,
      };
    }

    const session = toAuthSession(data);
    saveCachedSession(session);
    return { ok: true, session };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Network error syncing profile: ${err.message}`
          : "Network error syncing profile.",
    };
  }
}

export async function fetchCurrentUser(): Promise<
  | { ok: true; session: AuthSession }
  | { ok: false; error: string; unauthorized?: boolean }
> {
  try {
    const res = await authFetch("/api/auth/me/", {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (res.status === 401 || res.status === 403) {
      clearCachedSession();
      return {
        ok: false,
        unauthorized: true,
        error: "Your studio session has expired. Please sign in again.",
      };
    }

    const data = (await res.json().catch(() => null)) as
      | (BackendUser & { detail?: string; error?: string })
      | null;

    if (!res.ok || !data || typeof data.id !== "number") {
      return {
        ok: false,
        error:
          data?.detail ||
          data?.error ||
          `Failed to load creator profile (HTTP ${res.status}).`,
      };
    }

    const session = toAuthSession(data);
    saveCachedSession(session);
    return { ok: true, session };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Network error loading profile: ${err.message}`
          : "Network error loading profile.",
    };
  }
}

export async function resolveAuthSession(options?: {
  sync?: boolean;
}): Promise<AuthSession | null> {
  if (typeof window === "undefined" || !isSupabaseConfigured()) {
    clearCachedSession();
    return null;
  }

  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session?.access_token) {
      clearCachedSession();
      return null;
    }

    const supabaseUserId = data.session.user.id;
    const cached = getSession();

    // If account changed in another tab or OAuth flow, drop stale cached state
    if (cached && cached.supabaseId && cached.supabaseId !== supabaseUserId) {
      clearCachedSession();
    }

    const result = options?.sync
      ? await syncBackendUser(data.session.access_token)
      : await fetchCurrentUser();

    if (result.ok) {
      return result.session;
    }

    if ("unauthorized" in result && result.unauthorized) {
      clearCachedSession();
      return null;
    }

    // Fallback to sync if /me failed on first-time upsert edge case
    if (!options?.sync) {
      const synced = await syncBackendUser(data.session.access_token);
      if (synced.ok) {
        return synced.session;
      }
    }

    // Keep matching cached session across refreshes if backend is momentarily unreachable
    if (cached && cached.supabaseId === supabaseUserId) {
      return cached;
    }

    clearCachedSession();
    return null;
  } catch {
    clearCachedSession();
    return null;
  }
}

export async function signInWithGoogle(
  redirectPath = "/login"
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (typeof window === "undefined") {
    return { ok: false, error: "Google sign-in is only available in the browser." };
  }

  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error:
        "Supabase environment variables are missing. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    };
  }

  try {
    const supabase = getSupabaseClient();
    const redirectTo = `${window.location.origin}${redirectPath}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
      },
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to initiate Google OAuth sign-in.",
    };
  }
}

export async function logout(): Promise<void> {
  clearCachedSession();
  disconnectSocket();

  if (typeof window !== "undefined" && isSupabaseConfigured()) {
    try {
      const supabase = getSupabaseClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore signOut errors if session is already invalid
    }
  }
}
