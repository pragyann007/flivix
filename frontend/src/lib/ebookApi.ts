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
  chapters?: Array<{ order: number; name: string; status: string }>;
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

export async function fetchEbookStatus(
  ebookId: number
): Promise<EbookStatusResponse> {
  try {
    const res = await authFetch(`/api/ebooks/${ebookId}/`, {
      method: "GET",
      cache: "no-store",
    });

    const data = (await res.json().catch(() => null)) as
      | (Omit<EbookStatusResponse, "ok"> & { detail?: string })
      | null;

    if (!res.ok || !data) {
      return {
        ok: false,
        error: data?.detail || `Failed to check book progress (HTTP ${res.status}).`,
      };
    }

    return {
      ok: true,
      ...data,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Network error checking progress.",
    };
  }
}
