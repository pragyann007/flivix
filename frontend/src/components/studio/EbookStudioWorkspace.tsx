"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Loader2,
  Paperclip,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { getSocket } from "@/lib/socket";
import {
  ChapterStatusEvent,
  EbookCompletedEvent,
  EbookFailedEvent,
  EbookListItem,
  EbookStepEvent,
  fetchAllEbooks,
  fetchEbookStatus,
  HitlDecisionPayload,
  HitlInterruptPayload,
  HitlRequiredEvent,
  retryEbookGeneration,
  startEbookGeneration,
  submitOutlineApproval,
} from "@/lib/ebookApi";
import {
  mapBackendNodeToStation,
  WorkflowMap,
  WorkflowStationId,
} from "./WorkflowMap";
import { EbookReaderThemeStudio } from "./EbookReaderThemeStudio";

interface ChatMessage {
  id: string;
  sender: "user" | "press" | "system";
  text: string;
  timestamp: string;
  badge?: string;
}

interface ChapterProgressItem {
  order: number;
  name: string;
  status: string;
}

type WorkspaceView = "studio" | "library" | "reader";
type EbookStatusFilter =
  | "all"
  | "completed"
  | "drafting"
  | "paused"
  | "queued"
  | "failed";

const QUICK_PROMPTS = [
  {
    label: "Creator Growth Playbook",
    prompt:
      "Write a practical playbook for solo creators on turning their daily insights and tutorials into a cohesive, high-value digital book.",
    pages: 16,
  },
  {
    label: "System Design Field Guide",
    prompt:
      "Write a practical field guide on designing resilient distributed systems, covering backpressure, idempotency, and failure recovery.",
    pages: 18,
  },
  {
    label: "AI Workflows Handbook",
    prompt:
      "Author a hands-on handbook on building reliable multi-step AI workflows with human review checkpoints.",
    pages: 20,
  },
];

const CREATOR_STAGES: Array<{
  id: WorkflowStationId;
  title: string;
  subtitle: string;
}> = [
  {
    id: "briefing",
    title: "Idea Logged",
    subtitle: "Your book idea & page goal are queued",
  },
  {
    id: "research",
    title: "Voice & Notes Sync",
    subtitle: "Reading your writing style and uploaded notes",
  },
  {
    id: "blueprint",
    title: "Chapter Outline",
    subtitle: "Planning chapters and page pacing",
  },
  {
    id: "proofing",
    title: "Your Outline Check",
    subtitle: "Approve the outline or ask for changes",
  },
  {
    id: "pressroom",
    title: "Writing Chapters",
    subtitle: "Drafting and formatting every chapter",
  },
];

const FILTER_OPTIONS: Array<{ id: EbookStatusFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "completed", label: "Completed" },
  { id: "drafting", label: "Writing" },
  { id: "paused", label: "Needs Review" },
  { id: "queued", label: "Queued" },
  { id: "failed", label: "Failed" },
];

function nowTime(): string {
  return new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function describeStationArrival(station: WorkflowStationId): {
  badge: string;
  text: string;
  loadingLabel: string;
} {
  switch (station) {
    case "research":
      return {
        badge: "VOICE & NOTES",
        text: "Reading your writing voice and uploaded notes so the book sounds like you.",
        loadingLabel: "Checking your voice & notes...",
      };
    case "blueprint":
      return {
        badge: "CHAPTER OUTLINE",
        text: "Putting together your chapter-by-chapter outline and balancing page counts.",
        loadingLabel: "Building your chapter outline...",
      };
    case "proofing":
      return {
        badge: "READY FOR YOUR CHECK",
        text: "Your book outline is ready! Review it below—approve it to start writing or ask for tweaks.",
        loadingLabel: "Waiting for your outline approval...",
      };
    case "pressroom":
      return {
        badge: "WRITING CHAPTERS",
        text: "Outline approved! Now writing your chapters and picking matching design themes.",
        loadingLabel: "Writing and formatting your chapters...",
      };
    default:
      return {
        badge: "GETTING STARTED",
        text: "Your book idea is in! Warming up the studio to plan your outline.",
        loadingLabel: "Preparing your book workspace...",
      };
  }
}

function formatFriendlyFailureMessage(rawError?: string): string {
  const msg = (rawError || "").trim();
  if (!msg) {
    return "Something went wrong while writing your book. Your progress is saved—please retry in a moment.";
  }
  const lower = msg.toLowerCase();
  if (
    lower.includes("503") ||
    lower.includes("429") ||
    lower.includes("unavailable") ||
    lower.includes("resource_exhausted") ||
    lower.includes("high demand") ||
    lower.includes("rate limit") ||
    lower.includes("quota")
  ) {
    return "The AI model is currently experiencing a traffic spike / rate limit. Your progress is saved—please wait a few seconds and click Retry.";
  }
  return msg;
}

function getStatusPillClass(status: string): string {
  switch (status) {
    case "completed":
      return "border-[#166534] bg-[#DCFCE7] text-[#14532D]";
    case "drafting":
      return "border-[#00497F] bg-[#EFF6FF] text-[#00497F]";
    case "paused":
      return "border-[#904D00] bg-[#FEF3C7] text-[#78350F]";
    case "failed":
      return "border-[#BA1A1A] bg-[#FFDAD6] text-[#93000A]";
    default:
      return "border-[#1B1C19] bg-[#F5F3EE] text-[#474743]";
  }
}

interface EbookStudioWorkspaceProps {
  activeView: WorkspaceView;
  onChangeView: (view: WorkspaceView) => void;
  onBooksCountChange?: (count: number) => void;
}

export function EbookStudioWorkspace({
  activeView: viewMode,
  onChangeView: setViewMode,
  onBooksCountChange,
}: EbookStudioWorkspaceProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const activeEbookIdRef = useRef<number | null>(null);

  // Library state
  const [ebooksList, setEbooksList] = useState<EbookListItem[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<EbookStatusFilter>("all");

  // Socket.IO connection
  const [socketConnected, setSocketConnected] = useState(false);

  // Workflow execution state
  const [activeEbookId, setActiveEbookId] = useState<number | null>(null);
  const [activeBookTitle, setActiveBookTitle] = useState<string>("");
  const [activeStation, setActiveStation] =
    useState<WorkflowStationId>("briefing");
  const [completedStations, setCompletedStations] = useState<
    WorkflowStationId[]
  >([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isWaitingHitl, setIsWaitingHitl] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isFailed, setIsFailed] = useState(false);
  const [failedMessage, setFailedMessage] = useState<string | null>(null);
  const [retryingBookId, setRetryingBookId] = useState<number | null>(null);
  const [loadingStatusText, setLoadingStatusText] = useState<string>(
    "Preparing your book workspace..."
  );
  const [chapters, setChapters] = useState<ChapterProgressItem[]>([]);

  // HITL payload & decision state
  const [hitlPayload, setHitlPayload] = useState<HitlInterruptPayload | null>(
    null
  );
  const [showRevisionInput, setShowRevisionInput] = useState(false);
  const [revisionFeedback, setRevisionFeedback] = useState("");
  const [submittingDecision, setSubmittingDecision] = useState(false);
  const [hitlError, setHitlError] = useState<string | null>(null);
  const [hitlSubmittedDecision, setHitlSubmittedDecision] =
    useState<HitlDecisionPayload | null>(null);

  // Chat messages & composer state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      sender: "press",
      badge: "FLIVIX STUDIO",
      text: "Welcome to your Book Studio! Share your book idea below, pick your page goal, and we will check your writing voice, show you an outline to approve, write every chapter, and let you choose a theme before downloading your PDF.",
      timestamp: nowTime(),
    },
  ]);
  const [prompt, setPrompt] = useState("");
  const [title, setTitle] = useState("");
  const [desiredPages, setDesiredPages] = useState<number>(12);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    activeEbookIdRef.current = activeEbookId;
  }, [activeEbookId]);

  // Auto-expand chat composer smoothly without clipping
  useEffect(() => {
    const el = composerRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(220, Math.max(52, el.scrollHeight))}px`;
  }, [prompt]);

  const loadLibrary = useCallback(async () => {
    setLoadingLibrary(true);
    setLibraryError(null);
    const res = await fetchAllEbooks();
    setLoadingLibrary(false);
    if (!res.ok) {
      setLibraryError(res.error || "Could not load your books.");
      return;
    }
    setEbooksList(res.ebooks);
    onBooksCountChange?.(res.ebooks.length);
  }, [onBooksCountChange]);

  useEffect(() => {
    void loadLibrary();
  }, [loadLibrary]);

  const filteredEbooks = useMemo(() => {
    if (statusFilter === "all") return ebooksList;
    return ebooksList.filter(
      (b) => (b.status || "").toLowerCase() === statusFilter
    );
  }, [ebooksList, statusFilter]);

  const appendMessage = useCallback(
    (msg: Omit<ChatMessage, "id" | "timestamp">) => {
      setMessages((prev) => [
        ...prev,
        {
          ...msg,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: nowTime(),
        },
      ]);
    },
    []
  );

  const presentHitlOutline = useCallback(
    (payload: HitlInterruptPayload) => {
      setActiveStation((prev) => {
        setCompletedStations((done) =>
          done.includes(prev) ? done : [...done, prev]
        );
        return "proofing";
      });
      setActiveBookTitle(payload.title || `Book #${payload.ebook_id}`);
      setIsGenerating(false);
      setIsWaitingHitl(true);
      setSubmittingDecision(false);
      setHitlError(null);
      setHitlSubmittedDecision(null);
      setShowRevisionInput(false);
      setHitlPayload(payload);
      setLoadingStatusText("Waiting for your outline approval...");

      if (payload.generated_outline?.length) {
        setChapters(
          payload.generated_outline.map((ch) => ({
            order: ch.order,
            name: ch.title,
            status: "queued",
          }))
        );
      }

      const arrival = describeStationArrival("proofing");
      appendMessage({
        sender: "press",
        badge: arrival.badge,
        text: `Your outline for "${payload.title || `Book #${payload.ebook_id}`}" is ready below. Approve it to start writing, or tell us what to adjust.`,
      });
    },
    [appendMessage]
  );

  const handleCompletion = useCallback(
    (ebookId: number, resolvedTitle?: string) => {
      setActiveStation("pressroom");
      setCompletedStations([
        "briefing",
        "research",
        "blueprint",
        "proofing",
        "pressroom",
      ]);
      setIsGenerating(false);
      setIsWaitingHitl(false);
      setSubmittingDecision(false);
      setIsCompleted(true);
      setLoadingStatusText("Your book is complete!");
      if (resolvedTitle) {
        setActiveBookTitle(resolvedTitle);
      }

      appendMessage({
        sender: "press",
        badge: "BOOK COMPLETE",
        text: `All chapters for "${resolvedTitle || activeBookTitle || `Book #${ebookId}`}" are finished! Opening your reader & theme studio now.`,
      });

      void loadLibrary();
      // Smoothly transition into the dedicated reader & theme picker
      setTimeout(() => {
        setViewMode("reader");
      }, 650);
    },
    [activeBookTitle, appendMessage, loadLibrary, setViewMode]
  );

  const handleFailure = useCallback(
    (errorMsg?: string) => {
      const friendly = formatFriendlyFailureMessage(errorMsg);
      setIsGenerating(false);
      setIsWaitingHitl(false);
      setSubmittingDecision(false);
      setIsFailed(true);
      setFailedMessage(friendly);
      setLoadingStatusText("Generation stopped due to an issue.");
      appendMessage({
        sender: "system",
        badge: "GENERATION ISSUE",
        text: friendly,
      });
      void loadLibrary();
    },
    [appendMessage, loadLibrary]
  );

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, hitlPayload, isGenerating]);

  // Continuous Socket.IO listener using the single reusable client instance
  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => {
      setSocketConnected(true);
      if (activeEbookIdRef.current) {
        socket.emit("join_ebook_room", { ebook_id: activeEbookIdRef.current });
      }
    };

    const onDisconnect = () => {
      setSocketConnected(false);
    };

    const onEbookStep = (data: EbookStepEvent) => {
      if (activeEbookIdRef.current && data.ebook_id !== activeEbookIdRef.current) {
        return;
      }
      const nextStation = mapBackendNodeToStation(data.node);
      const arrival = describeStationArrival(nextStation);
      setLoadingStatusText(arrival.loadingLabel);

      setActiveStation((prev) => {
        if (prev !== nextStation) {
          setCompletedStations((done) =>
            done.includes(prev) ? done : [...done, prev]
          );
          appendMessage({
            sender: "press",
            badge: arrival.badge,
            text: arrival.text,
          });
        }
        return nextStation;
      });
    };

    const onChapterStatus = (data: ChapterStatusEvent) => {
      if (activeEbookIdRef.current && data.ebook_id !== activeEbookIdRef.current) {
        return;
      }
      setChapters((prev) => {
        const exists = prev.some((c) => c.order === data.order);
        if (!exists) {
          return [...prev, { order: data.order, name: data.name, status: data.status }].sort(
            (a, b) => a.order - b.order
          );
        }
        return prev.map((c) =>
          c.order === data.order
            ? { ...c, name: data.name || c.name, status: data.status }
            : c
        );
      });

      if (data.status === "generating") {
        setLoadingStatusText(`Writing Chapter ${data.order}: ${data.name}...`);
      } else if (data.status === "completed") {
        setLoadingStatusText(`Finished Chapter ${data.order}: ${data.name}`);
      } else if (data.status === "failed") {
        setLoadingStatusText(`Issue on Chapter ${data.order}: ${data.name}`);
      }
    };

    const onHitlRequired = (data: HitlRequiredEvent) => {
      if (!data?.payload) return;
      if (activeEbookIdRef.current && data.ebook_id !== activeEbookIdRef.current) {
        return;
      }
      presentHitlOutline(data.payload);
    };

    const onEbookCompleted = (data: EbookCompletedEvent) => {
      if (activeEbookIdRef.current && data.ebook_id !== activeEbookIdRef.current) {
        return;
      }
      handleCompletion(data.ebook_id);
    };

    const onEbookFailed = (data: EbookFailedEvent) => {
      if (activeEbookIdRef.current && data.ebook_id !== activeEbookIdRef.current) {
        return;
      }
      handleFailure(data.error);
    };

    if (socket.connected) {
      onConnect();
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("ebook_step", onEbookStep);
    socket.on("chapter_status", onChapterStatus);
    socket.on("hitl_required", onHitlRequired);
    socket.on("ebook_completed", onEbookCompleted);
    socket.on("ebook_failed", onEbookFailed);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("ebook_step", onEbookStep);
      socket.off("chapter_status", onChapterStatus);
      socket.off("hitl_required", onHitlRequired);
      socket.off("ebook_completed", onEbookCompleted);
      socket.off("ebook_failed", onEbookFailed);
    };
  }, [appendMessage, handleCompletion, handleFailure, presentHitlOutline]);

  // Fallback status sync while generating so HITL / completion is never missed
  useEffect(() => {
    if (!activeEbookId || !isGenerating) return;

    const timer = setInterval(async () => {
      const res = await fetchEbookStatus(activeEbookId);
      if (!res.ok) return;

      if (res.title) {
        setActiveBookTitle(res.title);
      }
      if (res.chapters?.length) {
        setChapters(res.chapters);
      }

      if (res.status === "paused" && res.outline && !isWaitingHitl) {
        presentHitlOutline({
          stage: "outline_approval",
          ebook_id: activeEbookId,
          title: res.title || `Book #${activeEbookId}`,
          short_description: res.short_description || "",
          generated_outline: res.outline,
        });
      } else if (res.status === "completed") {
        handleCompletion(activeEbookId, res.title);
      } else if (res.status === "failed") {
        const chapterErr = res.chapters?.find((c) => c.status === "failed")?.last_error;
        handleFailure(chapterErr);
      }
    }, 4000);

    return () => clearInterval(timer);
  }, [
    activeEbookId,
    isGenerating,
    isWaitingHitl,
    presentHitlOutline,
    handleCompletion,
    handleFailure,
  ]);

  const handleOpenBookFromLibrary = async (book: EbookListItem) => {
    setActiveEbookId(book.id);
    setActiveBookTitle(book.title || `Book #${book.id}`);
    setHitlPayload(null);
    setHitlSubmittedDecision(null);
    setHitlError(null);

    if (book.status === "completed") {
      setIsCompleted(true);
      setIsGenerating(false);
      setIsWaitingHitl(false);
      setActiveStation("pressroom");
      setCompletedStations([
        "briefing",
        "research",
        "blueprint",
        "proofing",
        "pressroom",
      ]);
      setViewMode("reader");
      return;
    }

    const socket = getSocket();
    socket.emit("join_ebook_room", { ebook_id: book.id });

    const detail = await fetchEbookStatus(book.id);
    if (detail.ok && detail.chapters?.length) {
      setChapters(detail.chapters);
    } else {
      setChapters([]);
    }

    setViewMode("studio");
    setIsCompleted(false);

    if (book.status === "paused" && Array.isArray(book.outline)) {
      presentHitlOutline({
        stage: "outline_approval",
        ebook_id: book.id,
        title: book.title || `Book #${book.id}`,
        short_description: book.short_description || "",
        generated_outline: book.outline,
      });
    } else if (book.status === "drafting" || book.status === "queued") {
      setIsGenerating(true);
      setIsWaitingHitl(false);
      setActiveStation(book.status === "drafting" ? "pressroom" : "briefing");
      appendMessage({
        sender: "press",
        badge: "RESUMED VIEW",
        text: `Tracking live progress for "${book.title || `Book #${book.id}`}".`,
      });
    } else {
      setIsGenerating(false);
      setIsWaitingHitl(false);
    }
  };

  const handleRetryBook = async (bookId: number, bookTitle?: string) => {
    if (retryingBookId === bookId) return;
    setRetryingBookId(bookId);
    setLibraryError(null);

    const socket = getSocket();
    const res = await retryEbookGeneration({
      ebookId: bookId,
      socketId: socket.id,
    });
    setRetryingBookId(null);

    if (!res.ok) {
      const errMsg = res.error || "Could not retry book.";
      setLibraryError(errMsg);
      setFailedMessage(errMsg);
      appendMessage({
        sender: "system",
        badge: "RETRY FAILED",
        text: errMsg,
      });
      return;
    }

    setActiveEbookId(bookId);
    if (bookTitle) setActiveBookTitle(bookTitle);
    setIsFailed(false);
    setFailedMessage(null);
    setIsCompleted(false);
    setIsWaitingHitl(false);
    setIsGenerating(true);
    setActiveStation("pressroom");
    setLoadingStatusText("Resuming from where it stopped...");
    setViewMode("studio");

    socket.emit("join_ebook_room", { ebook_id: bookId });

    const detail = await fetchEbookStatus(bookId);
    if (detail.ok && detail.chapters?.length) {
      setChapters(detail.chapters);
    }

    void loadLibrary();
    appendMessage({
      sender: "press",
      badge: "RETRYING FROM CHECKPOINT",
      text: `Resuming "${bookTitle || activeBookTitle || `Book #${bookId}`}" from the last saved checkpoint and failed chapter.`,
    });
  };

  const handleStartGeneration = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt || isGenerating) return;

    setSubmitError(null);
    setIsGenerating(true);
    setIsWaitingHitl(false);
    setIsCompleted(false);
    setIsFailed(false);
    setHitlPayload(null);
    setHitlSubmittedDecision(null);
    setHitlError(null);
    setChapters([]);
    setActiveStation("briefing");
    setCompletedStations([]);
    setActiveBookTitle(title.trim() || "New Book");
    setLoadingStatusText("Logging your idea and preparing your workspace...");

    const socket = getSocket();

    appendMessage({
      sender: "user",
      badge: `${desiredPages} PAGES`,
      text: title.trim()
        ? `${title.trim()} — ${trimmedPrompt}`
        : trimmedPrompt,
    });

    const res = await startEbookGeneration({
      prompt: trimmedPrompt,
      title: title.trim() || undefined,
      desiredPages,
      socketId: socket.id,
      files: attachedFiles,
    });

    if (!res.ok || !res.ebook_id) {
      setIsGenerating(false);
      setSubmitError(res.error || "Could not start your book right now.");
      appendMessage({
        sender: "system",
        badge: "COULD NOT START",
        text: res.error || "Could not start your book right now.",
      });
      return;
    }

    setActiveEbookId(res.ebook_id);
    setPrompt("");
    setTitle("");
    setAttachedFiles([]);

    socket.emit("join_ebook_room", { ebook_id: res.ebook_id });
    void loadLibrary();

    appendMessage({
      sender: "press",
      badge: "IN PROGRESS",
      text: "Got it! We're reading your writing voice and notes first, then we'll bring back a chapter outline for your approval.",
    });
  };

  const handleHitlDecision = async (decision: HitlDecisionPayload) => {
    if (!hitlPayload || submittingDecision) return;

    const socket = getSocket();
    setHitlError(null);
    setSubmittingDecision(true);

    const res = await submitOutlineApproval({
      ebookId: hitlPayload.ebook_id,
      decision: decision.decision,
      revisedPrompt:
        decision.decision === "revise" ? decision.revised_prompt : undefined,
      socketId: socket.id,
    });

    setSubmittingDecision(false);

    if (!res.ok) {
      setHitlError(res.error || "Could not send your decision. Please try again.");
      return;
    }

    setHitlSubmittedDecision(decision);
    setIsWaitingHitl(false);
    setIsGenerating(true);

    if (decision.decision === "revise") {
      setActiveStation("blueprint");
      setLoadingStatusText("Updating your chapter outline with your notes...");
      appendMessage({
        sender: "user",
        badge: "CHANGES REQUESTED",
        text: decision.revised_prompt,
      });
      appendMessage({
        sender: "press",
        badge: "UPDATING OUTLINE",
        text: "Got your feedback! Reworking the outline and I'll bring back the updated version for you to check.",
      });
    } else {
      setCompletedStations((done) =>
        done.includes("proofing") ? done : [...done, "proofing"]
      );
      setActiveStation("pressroom");
      setLoadingStatusText("Writing your chapters now...");
      appendMessage({
        sender: "user",
        badge: "OUTLINE APPROVED",
        text: "Looks great! Go ahead and write the chapters.",
      });
      appendMessage({
        sender: "press",
        badge: "WRITING CHAPTERS",
        text: "Outline approved! Drafting your chapters now—watch each chapter move from Queued to Drafted on the right.",
      });
    }
  };

  const totalOutlinePages =
    hitlPayload?.generated_outline?.reduce(
      (sum, ch) => sum + (ch.estimated_pages || 0),
      0
    ) ?? 0;

  const readerBook = useMemo(() => {
    if (activeEbookId) {
      return { id: activeEbookId, title: activeBookTitle };
    }
    const latestCompleted = ebooksList.find((b) => b.status === "completed");
    if (latestCompleted) {
      return {
        id: latestCompleted.id,
        title: latestCompleted.title || `Book #${latestCompleted.id}`,
      };
    }
    return null;
  }, [activeEbookId, activeBookTitle, ebooksList]);

  return (
    <div className="space-y-5">
      {/* Top Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#1B1C19] pb-4">
        <div>
          <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#93000B]">
            {viewMode === "library"
              ? "YOUR LIBRARY"
              : viewMode === "reader"
                ? "READER & DESIGN STUDIO"
                : "BOOK STUDIO"}
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#1B1C19] sm:text-3xl">
            {viewMode === "library"
              ? "My Books"
              : viewMode === "reader"
                ? "Preview, Pick a Theme & Export PDF"
                : "Write & Design Your Book"}
          </h1>
        </div>

        <div
          className={`inline-flex items-center gap-2 border-2 border-[#1B1C19] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase ${
            socketConnected
              ? "bg-[#DCFCE7] text-[#14532D]"
              : "bg-[#FEF3C7] text-[#78350F]"
          }`}
        >
          {socketConnected ? (
            <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{socketConnected ? "Live Sync" : "Reconnecting..."}</span>
        </div>
      </div>

      {/* VIEW 1: DEDICATED READER & THEME STUDIO */}
      {viewMode === "reader" &&
        (readerBook ? (
          <EbookReaderThemeStudio
            ebookId={readerBook.id}
            ebookTitle={readerBook.title}
            onBackToStudio={() => setViewMode("studio")}
          />
        ) : (
          <div className="border-2 border-[#1B1C19] bg-[#FFFFFF] p-8 text-center shadow-[4px_4px_0px_#1B1C19]">
            <h2 className="font-display text-xl font-bold text-[#1B1C19]">
              No finished book selected yet
            </h2>
            <p className="mt-2 font-sans text-sm text-[#474743]">
              Open a completed book from My Books or finish writing one in Book Studio to preview themes and export your PDF.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setViewMode("library")}
                className="cursor-pointer border-2 border-[#1B1C19] bg-[#F5F3EE] px-4 py-2 font-mono text-xs font-semibold uppercase text-[#1B1C19] hover:bg-[#EAE8E3]"
              >
                Browse My Books
              </button>
              <button
                type="button"
                onClick={() => setViewMode("studio")}
                className="cursor-pointer border-2 border-[#1B1C19] bg-[#93000B] px-4 py-2 font-mono text-xs font-semibold uppercase text-white hover:bg-[#B91C1C]"
              >
                Start a New Book
              </button>
            </div>
          </div>
        ))}

      {/* VIEW 2: MY BOOKS LIBRARY WITH CLIENT-SIDE FILTERING */}
      {viewMode === "library" && (
        <section className="space-y-4 border-2 border-[#1B1C19] bg-[#FFFFFF] p-5 shadow-[4px_4px_0px_#1B1C19]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#E4E2DD] pb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#1B1C19]">
                Your Books
              </h2>
              <p className="font-sans text-xs text-[#474743]">
                Filter by status, resume outline approvals, or open finished books to pick a theme and download PDFs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadLibrary()}
              disabled={loadingLibrary}
              className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#1B1C19] bg-[#F5F3EE] px-3 py-2 font-mono text-xs font-semibold uppercase text-[#1B1C19] hover:bg-[#EAE8E3]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingLibrary ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>
          </div>

          {/* Client-side Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {FILTER_OPTIONS.map((opt) => {
              const count =
                opt.id === "all"
                  ? ebooksList.length
                  : ebooksList.filter((b) => b.status === opt.id).length;
              const active = statusFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStatusFilter(opt.id)}
                  className={`cursor-pointer border-2 border-[#1B1C19] px-3 py-1 font-mono text-[11px] font-semibold uppercase transition-colors ${
                    active
                      ? "bg-[#1B1C19] text-white"
                      : "bg-[#FBF9F4] text-[#1B1C19] hover:bg-[#F5F3EE]"
                  }`}
                >
                  {opt.label} ({count})
                </button>
              );
            })}
          </div>

          {libraryError && (
            <div className="border-2 border-[#BA1A1A] bg-[#FFDAD6] px-4 py-3 font-sans text-xs text-[#93000A]">
              {libraryError}
            </div>
          )}

          {loadingLibrary ? (
            <div className="flex items-center gap-2 py-8 font-mono text-xs text-[#474743]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading your books...</span>
            </div>
          ) : filteredEbooks.length === 0 ? (
            <div className="border-2 border-dashed border-[#C8C6C2] bg-[#FBF9F4] p-8 text-center">
              <p className="font-sans text-sm text-[#474743]">
                No books match this filter yet.
              </p>
              <button
                type="button"
                onClick={() => setViewMode("studio")}
                className="mt-3 inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#1B1C19] bg-[#93000B] px-4 py-2 font-mono text-xs font-semibold uppercase text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create a Book</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredEbooks.map((book) => (
                <div
                  key={book.id}
                  className="flex flex-col justify-between border-2 border-[#1B1C19] bg-[#FBF9F4] p-4 shadow-[3px_3px_0px_#1B1C19] transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold text-[#474743]">
                        BOOK #{book.id}
                      </span>
                      <span
                        className={`border px-2 py-0.5 font-mono text-[9px] font-semibold uppercase ${getStatusPillClass(
                          book.status
                        )}`}
                      >
                        {book.status === "paused" ? "needs review" : book.status}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold text-[#1B1C19]">
                      {book.title || "Untitled Book"}
                    </h3>
                    <p className="mt-1 line-clamp-2 font-sans text-xs text-[#474743]">
                      {book.short_description || book.prompt}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#E4E2DD] pt-3">
                    <span className="font-mono text-[10px] text-[#474743]">
                      {book.actual_pages || book.desired_pages} pages
                    </span>
                    <div className="flex items-center gap-2">
                      {book.status === "failed" && (
                        <button
                          type="button"
                          disabled={retryingBookId === book.id}
                          onClick={() => void handleRetryBook(book.id, book.title)}
                          className="inline-flex cursor-pointer items-center gap-1 border-2 border-[#1B1C19] bg-[#93000B] px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-white hover:bg-[#B91C1C] disabled:opacity-50"
                        >
                          {retryingBookId === book.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <RotateCcw className="h-3 w-3" />
                          )}
                          <span>
                            {retryingBookId === book.id ? "Retrying..." : "Retry"}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleOpenBookFromLibrary(book)}
                        className="cursor-pointer border-2 border-[#1B1C19] bg-[#FFFFFF] px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-[#1B1C19] hover:bg-[#93000B] hover:text-white"
                      >
                        {book.status === "completed"
                          ? "Read & Pick Theme"
                          : book.status === "paused"
                            ? "Review Outline"
                            : "Open Studio"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* VIEW 3: MAIN STUDIO WORKSPACE (CHAT LEFT + CONSOLIDATED SIDEBAR RIGHT) */}
      {viewMode === "studio" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Main Interactive Chat & HITL Column (Breathing Room!) */}
          <section className="flex flex-col border-2 border-[#1B1C19] bg-[#FFFFFF] shadow-[4px_4px_0px_#1B1C19] xl:col-span-8">
            {/* Chat Header */}
            <div className="flex items-center justify-between border-b-2 border-[#1B1C19] bg-[#F5F3EE] px-4 py-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#93000B]" aria-hidden="true" />
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1C19]">
                  Writing Assistant &amp; Outline Review
                </span>
              </div>
              <div className="flex items-center gap-2">
                {activeEbookId && (
                  <span className="border border-[#1B1C19] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1B1C19]">
                    Book #{activeEbookId}
                  </span>
                )}
                <span className="font-mono text-[10px] font-semibold uppercase text-[#474743]">
                  {isWaitingHitl
                    ? "Needs Your Approval"
                    : isGenerating
                      ? "Working..."
                      : isCompleted
                        ? "Ready"
                        : "Ready for Your Idea"}
                </span>
              </div>
            </div>

            {/* Chat Timeline */}
            <div className="max-h-[540px] min-h-[340px] flex-1 space-y-3 overflow-y-auto bg-[#FBF9F4] p-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${
                    m.sender === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] border-2 border-[#1B1C19] p-3.5 transition-all duration-150 ${
                      m.sender === "user"
                        ? "bg-[#1B1C19] text-[#FBF9F4] shadow-[3px_3px_0px_#93000B]"
                        : m.sender === "system"
                          ? "bg-[#FFDAD6] text-[#93000A]"
                          : "bg-[#FFFFFF] text-[#1B1C19] shadow-[3px_3px_0px_#1B1C19]"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-4 font-mono text-[9px] uppercase tracking-wider opacity-80">
                      <span className="font-bold">
                        {m.badge || (m.sender === "user" ? "YOU" : "STUDIO")}
                      </span>
                      <span>{m.timestamp}</span>
                    </div>
                    <p className="font-sans text-sm leading-relaxed">{m.text}</p>
                  </div>
                </div>
              ))}

              {/* Retry Banner when current book failed */}
              {isFailed && activeEbookId && !isGenerating && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-[#BA1A1A] bg-[#FFDAD6] px-4 py-3 text-[#93000A] shadow-[3px_3px_0px_#1B1C19]">
                  <div>
                    <div className="font-mono text-[10px] font-bold uppercase tracking-wider">
                      Book #{activeEbookId} Stopped
                    </div>
                    <p className="font-sans text-xs text-[#1B1C19]">
                      {failedMessage ||
                        "Your progress is saved. Retry to continue from the failed chapter."}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={retryingBookId === activeEbookId}
                    onClick={() =>
                      void handleRetryBook(activeEbookId, activeBookTitle)
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#1B1C19] bg-[#93000B] px-4 py-2 font-mono text-xs font-semibold uppercase text-white hover:bg-[#B91C1C] disabled:opacity-50"
                  >
                    {retryingBookId === activeEbookId ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RotateCcw className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {retryingBookId === activeEbookId
                        ? "Retrying..."
                        : "Retry from Checkpoint"}
                    </span>
                  </button>
                </div>
              )}

              {/* Friendly Working / Loading Indicator */}
              {isGenerating && !isWaitingHitl && (
                <div className="flex items-center gap-3 border-2 border-[#1B1C19] bg-[#FEF3C7] px-4 py-3 text-[#78350F] shadow-[3px_3px_0px_#1B1C19]">
                  <Loader2
                    className="h-4 w-4 shrink-0 animate-spin text-[#904D00]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-wider">
                      In Progress
                    </div>
                    <p className="font-sans text-xs font-medium text-[#1B1C19]">
                      {loadingStatusText}
                    </p>
                  </div>
                </div>
              )}

              {/* Dynamic HITL Outline Approval Card */}
              {hitlPayload && (
                <div className="border-2 border-[#1B1C19] bg-[#FFFFFF] p-5 shadow-[4px_4px_0px_#904D00]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#E4E2DD] pb-3">
                    <div>
                      <span className="inline-block border border-[#904D00] bg-[#FEF3C7] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#78350F]">
                        YOUR OUTLINE IS READY FOR REVIEW
                      </span>
                      <h3 className="mt-2 font-display text-xl font-bold text-[#1B1C19]">
                        {hitlPayload.title}
                      </h3>
                    </div>
                    <div className="border-2 border-[#1B1C19] bg-[#F5F3EE] px-3 py-1.5 text-right font-mono text-[11px]">
                      <div className="font-bold text-[#1B1C19]">
                        {hitlPayload.generated_outline?.length || 0} Chapters
                      </div>
                      <div className="text-[10px] text-[#474743]">
                        ~{totalOutlinePages} Pages
                      </div>
                    </div>
                  </div>

                  {hitlPayload.short_description && (
                    <p className="mt-3 font-sans text-xs leading-relaxed text-[#474743]">
                      {hitlPayload.short_description}
                    </p>
                  )}

                  {/* Chapter Outline List */}
                  <div className="mt-4 space-y-2.5">
                    {(hitlPayload.generated_outline || []).map((ch) => (
                      <div
                        key={ch.order}
                        className="border border-[#1B1C19] bg-[#FBF9F4] p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-sans text-xs font-bold text-[#1B1C19]">
                            <span className="mr-2 font-mono text-[#93000B]">
                              CH.{String(ch.order).padStart(2, "0")}
                            </span>
                            {ch.title}
                          </div>
                          <span className="shrink-0 border border-[#1B1C19] bg-[#FFFFFF] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#1B1C19]">
                            {ch.estimated_pages}p
                          </span>
                        </div>
                        <p className="mt-1 font-sans text-xs leading-relaxed text-[#474743]">
                          {ch.description}
                        </p>
                      </div>
                    ))}
                  </div>

                  {hitlError && (
                    <div className="mt-3 border border-[#BA1A1A] bg-[#FFDAD6] px-3 py-2 font-sans text-xs text-[#93000A]">
                      {hitlError}
                    </div>
                  )}

                  {/* HITL Actions */}
                  {hitlSubmittedDecision ? (
                    <div className="mt-4 flex items-center gap-2 border-2 border-[#166534] bg-[#DCFCE7] px-3.5 py-2.5 font-sans text-xs font-medium text-[#14532D]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {hitlSubmittedDecision.decision === "approve"
                          ? "Outline approved! Your chapters are being written now."
                          : "Changes sent! Updating your outline now."}
                      </span>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3 border-t-2 border-[#E4E2DD] pt-4">
                      {showRevisionInput && (
                        <div className="space-y-2">
                          <textarea
                            rows={2}
                            value={revisionFeedback}
                            onChange={(e) => setRevisionFeedback(e.target.value)}
                            placeholder="Tell us what you'd like changed (e.g., 'Add a chapter on pricing' or 'Make Chapter 2 simpler')..."
                            className="w-full border-2 border-[#1B1C19] bg-[#FBF9F4] p-2.5 font-sans text-xs text-[#1B1C19] focus:bg-[#FFFFFF] focus:outline-none"
                          />
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-end gap-2.5">
                        {!showRevisionInput ? (
                          <button
                            type="button"
                            disabled={submittingDecision}
                            onClick={() => setShowRevisionInput(true)}
                            className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#1B1C19] bg-[#F5F3EE] px-3.5 py-2 font-mono text-xs font-semibold uppercase text-[#1B1C19] hover:bg-[#FEF3C7] disabled:opacity-50"
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Request Changes</span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={submittingDecision}
                              onClick={() => setShowRevisionInput(false)}
                              className="cursor-pointer border-2 border-[#1B1C19] bg-[#F5F3EE] px-3 py-2 font-mono text-xs font-semibold uppercase text-[#1B1C19]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={
                                submittingDecision || !revisionFeedback.trim()
                              }
                              onClick={() =>
                                void handleHitlDecision({
                                  decision: "revise",
                                  revised_prompt: revisionFeedback.trim(),
                                })
                              }
                              className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#1B1C19] bg-[#00497F] px-3.5 py-2 font-mono text-xs font-semibold uppercase text-white disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {submittingDecision ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <RotateCcw
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              )}
                              <span>Send Changes</span>
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          disabled={submittingDecision}
                          onClick={() =>
                            void handleHitlDecision({ decision: "approve" })
                          }
                          className="press-btn inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#1B1C19] bg-[#166534] px-4 py-2 font-mono text-xs font-semibold uppercase text-white hover:bg-[#15803D] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {submittingDecision ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <CheckCircle2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                          <span>
                            {submittingDecision
                              ? "Starting..."
                              : "Approve & Write Book"}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Quick Prompt Chips */}
            <div className="flex flex-wrap items-center gap-2 border-t-2 border-[#E4E2DD] bg-[#F5F3EE] px-4 py-2.5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#474743]">
                IDEAS:
              </span>
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp.label}
                  type="button"
                  onClick={() => {
                    setPrompt(qp.prompt);
                    setDesiredPages(qp.pages);
                  }}
                  className="cursor-pointer border border-[#1B1C19] bg-[#FFFFFF] px-2.5 py-1 font-mono text-[10px] font-semibold text-[#1B1C19] transition-colors hover:bg-[#FEF3C7]"
                >
                  {qp.label}
                </button>
              ))}
            </div>

            {/* Auto-Expanding Composer Form */}
            <form
              onSubmit={handleStartGeneration}
              className="border-t-2 border-[#1B1C19] bg-[#FFFFFF] p-4"
            >
              <div className="mb-2.5 flex flex-wrap items-center gap-2.5">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Working book title (optional)..."
                  className="min-w-[180px] flex-1 border-2 border-[#1B1C19] bg-[#FBF9F4] px-3 py-1.5 font-sans text-xs text-[#1B1C19] focus:bg-[#FFFFFF] focus:outline-none"
                />
                <label className="flex items-center gap-2 border-2 border-[#1B1C19] bg-[#F5F3EE] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#1B1C19]">
                  <span>PAGES:</span>
                  <input
                    type="number"
                    min={10}
                    max={40}
                    value={desiredPages}
                    onChange={(e) =>
                      setDesiredPages(
                        Math.max(10, Math.min(40, Number(e.target.value) || 10))
                      )
                    }
                    className="w-12 bg-transparent text-right font-mono focus:outline-none"
                  />
                </label>
              </div>

              {attachedFiles.length > 0 && (
                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  {attachedFiles.map((f, idx) => (
                    <span
                      key={`${f.name}-${idx}`}
                      className="inline-flex items-center gap-1 border border-[#1B1C19] bg-[#F5F3EE] px-2 py-0.5 font-mono text-[10px]"
                    >
                      {f.name}
                      <button
                        type="button"
                        onClick={() =>
                          setAttachedFiles((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {submitError && (
                <div className="mb-2.5 border border-[#BA1A1A] bg-[#FFDAD6] px-3 py-1.5 font-sans text-xs text-[#93000A]">
                  {submitError}
                </div>
              )}

              <div className="flex items-end gap-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.docx,.txt,application/pdf,text/plain"
                  onChange={(e) => {
                    if (e.target.files) {
                      setAttachedFiles(Array.from(e.target.files));
                    }
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach notes or drafts"
                  aria-label="Attach notes or files"
                  className="cursor-pointer border-2 border-[#1B1C19] bg-[#F5F3EE] p-3 text-[#1B1C19] transition-colors hover:bg-[#EAE8E3]"
                >
                  <Paperclip className="h-4 w-4" aria-hidden="true" />
                </button>

                <textarea
                  ref={composerRef}
                  rows={1}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void handleStartGeneration(e);
                    }
                  }}
                  placeholder="Describe the book you want to write..."
                  className="min-h-[52px] max-h-[220px] flex-1 resize-none overflow-y-auto border-2 border-[#1B1C19] bg-[#FBF9F4] px-3.5 py-3 font-sans text-sm leading-relaxed text-[#1B1C19] transition-[height] duration-75 focus:bg-[#FFFFFF] focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={isGenerating || !prompt.trim()}
                  className="press-btn inline-flex cursor-pointer items-center gap-2 border-2 border-[#1B1C19] bg-[#93000B] px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isGenerating ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{isGenerating ? "Creating..." : "Create Book"}</span>
                </button>
              </div>
            </form>
          </section>

          {/* Consolidated Right Sidebar: Book Progress + Live Chapters + Compact HUD Minimap */}
          <aside className="space-y-4 xl:col-span-4">
            {/* Book Progress & Chapters Card */}
            <div className="border-2 border-[#1B1C19] bg-[#FFFFFF] p-4 shadow-[4px_4px_0px_#1B1C19]">
              <div className="flex items-center justify-between border-b-2 border-[#E4E2DD] pb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#00497F]" aria-hidden="true" />
                  <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1C19]">
                    Book Progress
                  </h2>
                </div>
                <span className="font-mono text-[10px] font-semibold uppercase text-[#474743]">
                  {isCompleted
                    ? "Done"
                    : isWaitingHitl
                      ? "Review"
                      : isGenerating
                        ? "Active"
                        : "Standby"}
                </span>
              </div>

              <div className="mt-3 space-y-2">
                {CREATOR_STAGES.map((stage) => {
                  const isDone =
                    completedStations.includes(stage.id) &&
                    activeStation !== stage.id;
                  const isCurrent =
                    activeStation === stage.id && (isGenerating || isWaitingHitl);

                  return (
                    <div
                      key={stage.id}
                      className={`flex items-start gap-2.5 border p-2.5 transition-colors duration-150 ${
                        isCurrent
                          ? "border-[#93000B] bg-[#FEF3C7]"
                          : isDone
                            ? "border-[#166534] bg-[#DCFCE7]"
                            : "border-[#E4E2DD] bg-[#FBF9F4]"
                      }`}
                    >
                      <div className="mt-0.5 shrink-0">
                        {isDone ? (
                          <CheckCircle2 className="h-4 w-4 text-[#166534]" />
                        ) : isCurrent ? (
                          <Loader2 className="h-4 w-4 animate-spin text-[#93000B]" />
                        ) : (
                          <Clock className="h-4 w-4 text-[#8C8A84]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-sans text-xs font-bold text-[#1B1C19]">
                          {stage.title}
                        </div>
                        <div className="font-sans text-[11px] text-[#474743]">
                          {stage.subtitle}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {chapters.length > 0 && (
                <div className="mt-4 border-t-2 border-[#E4E2DD] pt-3">
                  <div className="mb-2 flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-wider text-[#474743]">
                    <span>
                      Chapters (
                      {chapters.filter((c) => c.status === "completed").length}/
                      {chapters.length})
                    </span>
                    {isCompleted && (
                      <button
                        type="button"
                        onClick={() => setViewMode("reader")}
                        className="cursor-pointer font-mono text-[10px] font-bold text-[#93000B] underline"
                      >
                        Pick Theme &amp; Export
                      </button>
                    )}
                  </div>
                  <div className="max-h-[220px] space-y-1.5 overflow-y-auto">
                    {chapters.map((ch) => (
                      <div
                        key={ch.order}
                        className="flex items-center justify-between gap-2 border border-[#1B1C19] bg-[#FBF9F4] px-2.5 py-1.5 text-xs transition-colors duration-150"
                      >
                        <span className="truncate font-sans font-medium text-[#1B1C19]">
                          {ch.order}. {ch.name}
                        </span>
                        <span
                          className={`shrink-0 font-mono text-[9px] font-semibold uppercase ${
                            ch.status === "completed"
                              ? "text-[#166534]"
                              : ch.status === "generating"
                                ? "text-[#904D00]"
                                : ch.status === "failed"
                                  ? "text-[#93000A]"
                                  : "text-[#474743]"
                          }`}
                        >
                          {ch.status === "completed"
                            ? "Drafted"
                            : ch.status === "generating"
                              ? "Writing..."
                              : ch.status === "failed"
                                ? "Failed"
                                : "Queued"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Compact HUD-style Floorplan Minimap */}
            <WorkflowMap
              compact
              activeStation={activeStation}
              completedStations={completedStations}
              isWaitingHitl={isWaitingHitl}
              isCompleted={isCompleted}
            />
          </aside>
        </div>
      )}
    </div>
  );
}
