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

export interface RoomJoinedEvent {
  ebook_id: number;
  status: string;
  title: string;
}

export type HitlDecisionPayload =
  | { approved: true; notes?: string }
  | { revise: true; feedback?: string };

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
    const res = await fetch("/api/ebooks/", {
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
