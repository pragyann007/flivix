import { authFetch } from "./auth";

export interface OutlineChapterItem {
  order: number;
  title: string;
  description: string;
  estimated_pages: number;
}

export interface HitlInterruptPayload {
  stage: string;
  ebook_id: number;
  title: string;
  short_description: string;
  generated_outline: OutlineChapterItem[];
}

export interface EbookStepEvent {
  ebook_id: number;
  node: string;
  status: string;
}

export interface HitlRequiredEvent {
  ebook_id: number;
  payload: HitlInterruptPayload;
}

export interface EbookCompletedEvent {
  ebook_id: number;
  status: string;
}

export interface ChapterStatusEvent {
  ebook_id: number;
  order: number;
  name: string;
  status: string;
  error?: string;
}

export interface EbookListItem {
  id: number;
  title: string;
  short_description: string;
  prompt: string;
  desired_pages: number;
  actual_pages: number | null;
  last_completed_chapter: number;
  outline: OutlineChapterItem[] | Record<string, unknown>;
  status: "queued" | "drafting" | "paused" | "completed" | "failed" | string;
  created_at: string;
  updated_at: string;
}

export interface EbookThemeItem {
  id: number;
  slug?: string;
  name: string;
  rationale?: string;
  template_key?: string;
  tokens: Record<string, string>;
  is_prior: boolean;
  is_ai_suggested: boolean;
}

export interface EbookFailedEvent {
  ebook_id: number;
  status?: string;
  error?: string;
}

export interface RoomJoinedEvent {
  ebook_id: number;
  status: string;
  title: string;
}

export type HitlDecisionPayload =
  | { decision: "approve" }
  | { decision: "revise"; revised_prompt: string };

export interface EbookStatusResponse {
  ok: boolean;
  ebook_id?: number;
  status?: string;
  title?: string;
  short_description?: string;
  actual_pages?: number;
  last_completed_chapter?: number;
  outline?: OutlineChapterItem[];
  chapters?: Array<{
    order: number;
    name: string;
    status: string;
    last_error?: string;
  }>;
  error?: string;
}

export interface StartEbookParams {
  prompt: string;
  title?: string;
  shortDescription?: string;
  desiredPages?: number;
  socketId?: string;
  files?: File[];
}

export interface StartEbookResponse {
  ok: boolean;
  ebook_id?: number;
  thread_id?: string;
  message?: string;
  error?: string;
}

export async function startEbookGeneration(
  params: StartEbookParams
): Promise<StartEbookResponse> {
  const formData = new FormData();
  formData.append("prompt", params.prompt.trim());

  if (params.title?.trim()) {
    formData.append("title", params.title.trim());
  }
  if (params.shortDescription?.trim()) {
    formData.append("short_description", params.shortDescription.trim());
  }
  if (params.desiredPages !== undefined) {
    formData.append("desired_pages", String(params.desiredPages));
  }
  if (params.socketId) {
    formData.append("socket_id", params.socketId);
  }
  if (params.files && params.files.length > 0) {
    for (const file of params.files) {
      formData.append("files", file);
    }
  }

  try {
    const res = await authFetch("/api/ebooks/", {
      method: "POST",
      body: formData,
    });

    const contentType = res.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    const data = isJson
      ? ((await res.json()) as {
          message?: string;
          ebook_id?: number;
          thread_id?: string;
          detail?: string;
        })
      : null;

    if (!res.ok) {
      return {
        ok: false,
        error:
          data?.message ||
          data?.detail ||
          `Failed to start e-book generation (HTTP ${res.status}).`,
      };
    }

    return {
      ok: true,
      ebook_id: data?.ebook_id,
      thread_id: data?.thread_id,
      message: data?.message,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Network error contacting /api/ebooks/: ${err.message}`
          : "Network error contacting /api/ebooks/.",
    };
  }
}

export async function submitOutlineApproval(params: {
  ebookId: number;
  decision: "approve" | "revise";
  revisedPrompt?: string;
  socketId?: string;
}): Promise<{ ok: boolean; message?: string; error?: string }> {
  try {
    const res = await authFetch(`/api/ebooks/${params.ebookId}/outline_approval/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decision: params.decision,
        revised_prompt: params.revisedPrompt,
        socket_id: params.socketId,
      }),
    });

    const data = (await res.json().catch(() => null)) as {
      message?: string;
      error?: string;
      detail?: string;
    } | null;

    if (!res.ok) {
      return {
        ok: false,
        error:
          data?.error ||
          data?.message ||
          data?.detail ||
          `Could not submit your decision (HTTP ${res.status}).`,
      };
    }

    return {
      ok: true,
      message: data?.message,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Connection error: ${err.message}`
          : "Connection error while sending your decision.",
    };
  }
}

export async function retryEbookGeneration(params: {
  ebookId: number;
  socketId?: string;
}): Promise<{ ok: boolean; message?: string; error?: string }> {
  try {
    const res = await authFetch(`/api/ebooks/${params.ebookId}/retry/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        socket_id: params.socketId,
      }),
    });

    const data = (await res.json().catch(() => null)) as {
      message?: string;
      error?: string;
      detail?: string;
    } | null;

    if (!res.ok) {
      return {
        ok: false,
        error:
          data?.error ||
          data?.message ||
          data?.detail ||
          `Could not retry book (HTTP ${res.status}).`,
      };
    }

    return {
      ok: true,
      message: data?.message,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Connection error: ${err.message}`
          : "Connection error while retrying book.",
    };
  }
}

export async function fetchEbookStatus(
  ebookId: number
): Promise<EbookStatusResponse> {
  try {
    const res = await authFetch(`/api/ebooks/${ebookId}/`, {
      method: "GET",
      cache: "no-store",
    });

    const json = (await res.json().catch(() => null)) as {
      data?: Array<
        Omit<EbookStatusResponse, "ok"> & { id?: number }
      >;
      detail?: string;
    } | null;

    if (!res.ok || !json) {
      return {
        ok: false,
        error: json?.detail || `Failed to check book progress (HTTP ${res.status}).`,
      };
    }

    const record = Array.isArray(json.data) ? json.data[0] : undefined;
    if (!record) {
      return {
        ok: false,
        error: "Book record not found.",
      };
    }

    return {
      ok: true,
      ebook_id: record.id ?? ebookId,
      ...record,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Network error checking progress.",
    };
  }
}

export async function fetchAllEbooks(): Promise<{
  ok: boolean;
  ebooks: EbookListItem[];
  error?: string;
}> {
  try {
    const res = await authFetch("/api/ebooks/", {
      method: "GET",
      cache: "no-store",
    });

    if (res.status === 404) {
      return { ok: true, ebooks: [] };
    }

    const json = (await res.json().catch(() => null)) as {
      ebooks?: EbookListItem[];
      detail?: string;
    } | null;

    if (!res.ok || !json) {
      return {
        ok: false,
        ebooks: [],
        error: json?.detail || `Could not load your books (HTTP ${res.status}).`,
      };
    }

    return {
      ok: true,
      ebooks: json.ebooks ?? [],
    };
  } catch (err) {
    return {
      ok: false,
      ebooks: [],
      error: err instanceof Error ? err.message : "Network error loading books.",
    };
  }
}

export async function fetchEbookThemes(
  ebookId: number,
  includeCrossBook = false
): Promise<{ ok: boolean; themes: EbookThemeItem[]; error?: string }> {
  try {
    const qs = includeCrossBook ? "?include_cross_book=true" : "";
    const res = await authFetch(`/api/ebooks/${ebookId}/themes/${qs}`, {
      method: "GET",
      cache: "no-store",
    });

    const json = (await res.json().catch(() => null)) as {
      themes?: EbookThemeItem[];
      detail?: string;
    } | null;

    if (!res.ok || !json) {
      return {
        ok: false,
        themes: [],
        error: json?.detail || `Failed to load themes (HTTP ${res.status}).`,
      };
    }

    return { ok: true, themes: json.themes ?? [] };
  } catch (err) {
    return {
      ok: false,
      themes: [],
      error: err instanceof Error ? err.message : "Network error loading themes.",
    };
  }
}

export async function fetchEbookPreviewHtml(
  ebookId: number,
  themeId?: number | null,
  templateKey?: string | null
): Promise<{ ok: boolean; html?: string; error?: string }> {
  try {
    const params = new URLSearchParams();
    if (themeId) params.set("theme_id", String(themeId));
    if (templateKey) params.set("template_key", templateKey);
    const qs = params.toString() ? `?${params.toString()}` : "";

    const res = await authFetch(`/api/ebooks/${ebookId}/preview/${qs}`, {
      method: "GET",
      cache: "no-store",
    });

    if (!res.ok) {
      return {
        ok: false,
        error: `Preview unavailable (HTTP ${res.status}).`,
      };
    }

    const html = await res.text();
    return { ok: true, html };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error loading preview.",
    };
  }
}

export async function fetchEbookPdfBlob(
  ebookId: number,
  themeId?: number | null,
  templateKey?: string | null
): Promise<{ ok: boolean; blobUrl?: string; error?: string }> {
  try {
    const params = new URLSearchParams();
    if (themeId) params.set("theme_id", String(themeId));
    if (templateKey) params.set("template_key", templateKey);
    const qs = params.toString() ? `?${params.toString()}` : "";

    const res = await authFetch(`/api/ebooks/${ebookId}/download/${qs}`, {
      method: "GET",
    });

    if (!res.ok) {
      return {
        ok: false,
        error: `PDF rendering failed (HTTP ${res.status}).`,
      };
    }

    const rawBlob = await res.blob();
    const pdfBlob = new Blob([rawBlob], { type: "application/pdf" });
    const blobUrl = window.URL.createObjectURL(pdfBlob);
    return { ok: true, blobUrl };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error loading PDF.",
    };
  }
}

export async function downloadEbookPdf(
  ebookId: number,
  themeId?: number | null,
  templateKey?: string | null,
  filename?: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await fetchEbookPdfBlob(ebookId, themeId, templateKey);
  if (!res.ok || !res.blobUrl) {
    return { ok: false, error: res.error || "PDF download failed." };
  }

  const a = document.createElement("a");
  a.href = res.blobUrl;
  a.download = filename || `flivix_ebook_${ebookId}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(res.blobUrl);
  return { ok: true };
}
