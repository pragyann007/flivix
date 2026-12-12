export interface AuthSession {
  userId: number;
  username: string;
  studioSlug: string;
  role: string;
  authenticatedAt: string;
}

export const DEMO_CREDENTIALS = {
  username: "Sushant",
  password: "Sush@123",
  userId: 3,
} as const;

const SESSION_STORAGE_KEY = "flivix_press_session";
const SESSION_COOKIE_NAME = "flivix_press_auth";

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

export function loginWithCredentials(
  username: string,
  password: string
): { ok: true; session: AuthSession } | { ok: false; error: string } {
  const trimmedUser = username.trim();
  if (
    trimmedUser !== DEMO_CREDENTIALS.username ||
    password !== DEMO_CREDENTIALS.password
  ) {
    return {
      ok: false,
      error: "Invalid studio credentials. Use Sushant / Sush@123 or click Fill Demo Credentials.",
    };
  }

  const session: AuthSession = {
    userId: DEMO_CREDENTIALS.userId,
    username: DEMO_CREDENTIALS.username,
    studioSlug: "/sushant-press-studio",
    role: "Creator & Editor-in-Chief",
    authenticatedAt: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    document.cookie = `${SESSION_COOKIE_NAME}=1; path=/; max-age=604800; SameSite=Lax`;
  }

  return { ok: true, session };
}

export function logout(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(SESSION_STORAGE_KEY);
  document.cookie = `${SESSION_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
}
