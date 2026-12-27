import { authFetch } from "./auth";

export type SourceType = "text" | "file";
export type SourceStatus = "pending" | "processing" | "ready" | "failed";

export interface KnowledgeSourceItem {
  id: number;
  source_type: SourceType;
  title: string;
  status: SourceStatus;
  chunk_count: number;
  created_at?: string;
  error_message?: string;
}

export interface IngestPayload {
  title?: string;
  rawText?: string;
  files?: File[];
  userId?: number;
}

export interface PersonaState {
  current_persona: string;
  syncedFromBackend: boolean;
}

const LOCAL_PERSONA_KEY_PREFIX = "flivix_digital_persona_user_";

export const DEFAULT_LOCAL_PERSONA =
  "Direct, printshop-confident educator focused on structured clarity. Writes for practitioners who value concrete derivations, clear terminology, and actionable frameworks over filler.";

function getLocalPersona(userId: number): string {
  if (typeof window === "undefined") return DEFAULT_LOCAL_PERSONA;
  return (
    window.localStorage.getItem(`${LOCAL_PERSONA_KEY_PREFIX}${userId}`) ||
    DEFAULT_LOCAL_PERSONA
  );
}

function setLocalPersona(userId: number, value: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(`${LOCAL_PERSONA_KEY_PREFIX}${userId}`, value);
}

export async function fetchKnowledgeSources(): Promise<{
  results: KnowledgeSourceItem[];
  error?: string;
}> {
  try {
    const res = await authFetch("/api/knowledge/", {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) {
      const text = await res.text();
      return {
        results: [],
        error: `Backend returned ${res.status}: ${text.slice(0, 140)}`,
      };
    }

    const data = (await res.json()) as { results?: KnowledgeSourceItem[] };
    return { results: data.results ?? [] };
  } catch (err) {
    return {
      results: [],
      error:
        err instanceof Error
          ? `Could not reach Django knowledge API (${err.message}).`
          : "Could not reach Django knowledge API.",
    };
  }
}

export async function ingestKnowledgeSource(
  payload: IngestPayload
): Promise<{
  ok: boolean;
  created: KnowledgeSourceItem[];
  error?: string;
}> {
  const formData = new FormData();
  if (payload.title?.trim()) {
    formData.append("title", payload.title.trim());
  }
  if (payload.rawText?.trim()) {
    formData.append("raw_text", payload.rawText.trim());
  }
  if (payload.userId !== undefined) {
    formData.append("user_id", String(payload.userId));
  }
  if (payload.files && payload.files.length > 0) {
    for (const file of payload.files) {
      formData.append("files", file);
    }
  }

  try {
    const res = await authFetch("/api/knowledge/", {
      method: "POST",
      body: formData,
    });

    const contentType = res.headers.get("content-type") || "";
    if (!res.ok) {
      if (contentType.includes("application/json")) {
        const errData = (await res.json()) as { error?: string; detail?: string };
        return {
          ok: false,
          created: [],
          error:
            errData.error ||
            errData.detail ||
            `Ingestion failed with status ${res.status}.`,
        };
      }
      return {
        ok: false,
        created: [],
        error: `Ingestion failed with status ${res.status}. Check Django server logs.`,
      };
    }

    const data = (await res.json()) as { created?: KnowledgeSourceItem[] };
    return {
      ok: true,
      created: data.created ?? [],
    };
  } catch (err) {
    return {
      ok: false,
      created: [],
      error:
        err instanceof Error
          ? `Network error during ingestion: ${err.message}`
          : "Network error during ingestion.",
    };
  }
}

export async function deleteKnowledgeSource(
  id: number
): Promise<{ ok: boolean; unsupportedOnBackend?: boolean; error?: string }> {
  try {
    const res = await authFetch(`/api/knowledge/${id}`, {
      method: "DELETE",
    });

    if (res.status === 204 || res.status === 200) {
      return { ok: true };
    }

    if (res.status === 404 || res.status === 405) {
      return {
        ok: false,
        unsupportedOnBackend: true,
        error:
          "Delete route (/api/knowledge/<id>/) is not wired in backend/apps/knowledge/urls.py yet.",
      };
    }

    return {
      ok: false,
      error: `Failed to delete source (status ${res.status}).`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete source.",
    };
  }
}

export async function fetchDigitalPersona(
  userId: number
): Promise<PersonaState> {
  try {
    const res = await authFetch(`/api/knowledge/persona/`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (res.ok) {
      const json = (await res.json()) as {
        data?: { current_persona?: string } | string;
      };
      const text =
        typeof json.data === "string"
          ? json.data
          : json.data?.current_persona || "";
      if (text) {
        setLocalPersona(userId, text);
        return { current_persona: text, syncedFromBackend: true };
      }
    }
  } catch {
    // Fall back to local persona state if endpoint is not yet routed
  }

  return {
    current_persona: getLocalPersona(userId),
    syncedFromBackend: false,
  };
}

export async function updateDigitalPersona(
  currentPersona: string,
  userId: number
): Promise<{ ok: boolean; syncedFromBackend: boolean; error?: string }> {
  const trimmed = currentPersona.trim();
  if (!trimmed) {
    return {
      ok: false,
      syncedFromBackend: false,
      error: "Digital Persona text cannot be empty.",
    };
  }

  setLocalPersona(userId, trimmed);

  try {
    const res = await authFetch(`/api/knowledge/persona/`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        current_persona: trimmed,
        user_id: userId,
      }),
    });

    if (res.ok) {
      return { ok: true, syncedFromBackend: true };
    }
  } catch {
    // Backend route may not be wired in urls.py yet; local state is saved
  }

  return {
    ok: true,
    syncedFromBackend: false,
  };
}
