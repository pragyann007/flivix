"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Loader2,
  Paperclip,
  RotateCcw,
  Send,
  Sparkles,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { getSocket } from "@/lib/socket";
import {
  EbookCompletedEvent,
  EbookFailedEvent,
  EbookStepEvent,
  fetchEbookStatus,
  HitlDecisionPayload,
  HitlInterruptPayload,
  HitlRequiredEvent,
  startEbookGeneration,
  submitOutlineApproval,
} from "@/lib/ebookApi";
import {
  mapBackendNodeToStation,
  WorkflowMap,
  WorkflowStationId,
} from "./WorkflowMap";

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
    title: "Brief Logged",
    subtitle: "Your book idea & target length are queued",
  },
  {
    id: "research",
    title: "Voice & Knowledge Sync",
    subtitle: "Pulling your persona, tone, and reference notes",
  },
  {
    id: "blueprint",
    title: "Chapter Blueprint",
    subtitle: "Structuring chapters and pacing",
  },
  {
    id: "proofing",
    title: "Your Outline Review",
    subtitle: "Approve the outline or request tweaks",
  },
  {
    id: "pressroom",
    title: "Chapter Drafting",
    subtitle: "Writing and formatting every chapter",
  },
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
        badge: "VOICE & RESEARCH",
        text: "Gathering your writing voice, persona, and uploaded notes so the book sounds unmistakably like you.",
        loadingLabel: "Researching your voice & knowledge base...",
      };
    case "blueprint":
      return {
        badge: "CHAPTER BLUEPRINT",
        text: "Designing your chapter-by-chapter outline and balancing page counts across each section.",
        loadingLabel: "Crafting your chapter outline...",
      };
    case "proofing":
      return {
        badge: "READY FOR YOUR REVIEW",
        text: "Your book outline is ready! Take a look below—you can approve it to start writing or ask for revisions.",
        loadingLabel: "Waiting for your outline approval...",
      };
    case "pressroom":
      return {
        badge: "WRITING CHAPTERS",
        text: "Your outline is locked in! Now drafting your chapters with structured callouts, insights, and examples.",
        loadingLabel: "Writing and formatting your chapters...",
      };
    default:
      return {
        badge: "GETTING STARTED",
        text: "Your book brief is in! Warming up the pressroom to start researching and outlining.",
        loadingLabel: "Preparing your book workspace...",
      };
  }
}

export function EbookStudioWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const activeEbookIdRef = useRef<number | null>(null);

  // Socket.IO connection
  const [socketConnected, setSocketConnected] = useState(false);

  // Workflow execution state
  const [activeEbookId, setActiveEbookId] = useState<number | null>(null);
  const [activeStation, setActiveStation] =
    useState<WorkflowStationId>("briefing");
  const [completedStations, setCompletedStations] = useState<
    WorkflowStationId[]
  >([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isWaitingHitl, setIsWaitingHitl] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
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
      text: "Welcome to your E-book Studio! Share your book idea below, choose your target page count, and I will research your voice, propose an outline for your approval, and write the full edition.",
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
            status: "pending",
          }))
        );
      }

      const arrival = describeStationArrival("proofing");
      appendMessage({
        sender: "press",
        badge: arrival.badge,
        text: `Your outline for "${payload.title || `Book #${payload.ebook_id}`}" is ready to review below. Approve it to begin writing, or share what you'd like changed.`,
      });
    },
    [appendMessage]
  );

  const handleCompletion = useCallback(
    (ebookId: number) => {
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
      setLoadingStatusText("Your e-book is complete!");

      appendMessage({
        sender: "press",
        badge: "EDITION COMPLETE",
        text: `All chapters for "${hitlPayload?.title || `Book #${ebookId}`}" are finished and saved! Your edition is ready.`,
      });
    },
    [appendMessage, hitlPayload?.title]
  );

  const handleFailure = useCallback(
    (errorMsg?: string) => {
      setIsGenerating(false);
      setIsWaitingHitl(false);
      setSubmittingDecision(false);
      setLoadingStatusText("Generation paused due to an issue.");
      appendMessage({
        sender: "system",
        badge: "GENERATION ISSUE",
        text:
          errorMsg ||
          "Something went wrong while crafting your book. Please try again in a moment.",
      });
    },
    [appendMessage]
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

    const onHitlRequired = (data: HitlRequiredEvent) => {
      if (!data?.payload) return;
      presentHitlOutline(data.payload);
    };

    const onEbookCompleted = (data: EbookCompletedEvent) => {
      handleCompletion(data.ebook_id);
    };

    const onEbookFailed = (data: EbookFailedEvent) => {
      handleFailure(data.error);
    };

    if (socket.connected) {
      onConnect();
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("ebook_step", onEbookStep);
    socket.on("hitl_required", onHitlRequired);
    socket.on("ebook_completed", onEbookCompleted);
    socket.on("ebook_failed", onEbookFailed);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("ebook_step", onEbookStep);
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
        handleCompletion(activeEbookId);
      } else if (res.status === "failed") {
        handleFailure("Book generation could not be completed. Please try again.");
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

  const handleStartGeneration = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt || isGenerating) return;

    setSubmitError(null);
    setIsGenerating(true);
    setIsWaitingHitl(false);
    setIsCompleted(false);
    setHitlPayload(null);
    setHitlSubmittedDecision(null);
    setHitlError(null);
    setChapters([]);
    setActiveStation("briefing");
    setCompletedStations([]);
    setLoadingStatusText("Logging your brief and preparing your workspace...");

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

    appendMessage({
      sender: "press",
      badge: "IN PROGRESS",
      text: "Got it! We're reviewing your voice and notes first, then we'll build your chapter outline for your approval.",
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
      setLoadingStatusText("Updating your chapter outline with your feedback...");
      appendMessage({
        sender: "user",
        badge: "REVISION REQUESTED",
        text: decision.revised_prompt,
      });
      appendMessage({
        sender: "press",
        badge: "REVISING OUTLINE",
        text: "Got your notes! Reworking the chapter outline and I'll bring back the updated version for your review.",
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
        text: "Outline approved! Drafting your chapters now—you can watch progress on the right.",
      });
    }
  };

  const totalOutlinePages =
    hitlPayload?.generated_outline?.reduce(
      (sum, ch) => sum + (ch.estimated_pages || 0),
      0
    ) ?? 0;

  return (
    <div className="space-y-6">
      {/* Top Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#1B1C19] pb-4">
        <div>
          <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#93000B]">
            CREATOR PRESSROOM
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#1B1C19] sm:text-3xl">
            E-book Creation Studio
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeEbookId && (
            <span className="border-2 border-[#1B1C19] bg-[#FFFFFF] px-3 py-1.5 font-mono text-[11px] font-semibold text-[#1B1C19]">
              Edition #{activeEbookId}
            </span>
          )}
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
            <span>{socketConnected ? "Live Sync Active" : "Reconnecting..."}</span>
          </div>
        </div>
      </div>

      {/* Live Gamified Floorplan */}
      <WorkflowMap
        activeStation={activeStation}
        completedStations={completedStations}
        isWaitingHitl={isWaitingHitl}
        isCompleted={isCompleted}
      />

      {/* Interactive Chat + Creator Progress Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Main Interactive Chat & HITL Column */}
        <section className="flex flex-col border-2 border-[#1B1C19] bg-[#FFFFFF] shadow-[4px_4px_0px_#1B1C19] xl:col-span-8">
          {/* Chat Header */}
          <div className="flex items-center justify-between border-b-2 border-[#1B1C19] bg-[#F5F3EE] px-4 py-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#93000B]" aria-hidden="true" />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1C19]">
                Editorial Assistant &amp; Outline Review
              </span>
            </div>
            <span className="font-mono text-[10px] font-semibold uppercase text-[#474743]">
              {isWaitingHitl
                ? "Needs Your Approval"
                : isGenerating
                  ? "Working on Your Book..."
                  : isCompleted
                    ? "Edition Ready"
                    : "Ready for Your Idea"}
            </span>
          </div>

          {/* Chat Timeline */}
          <div className="max-h-[460px] min-h-[280px] flex-1 space-y-3 overflow-y-auto bg-[#FBF9F4] p-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${
                  m.sender === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] border-2 border-[#1B1C19] p-3.5 ${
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
                        : "Revision notes sent! Updating your outline now."}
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
                          placeholder="Tell us what you'd like changed (e.g., 'Add a chapter on monetization' or 'Make Chapter 2 more practical')..."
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
                className="cursor-pointer border border-[#1B1C19] bg-[#FFFFFF] px-2.5 py-1 font-mono text-[10px] font-semibold text-[#1B1C19] hover:bg-[#FEF3C7]"
              >
                {qp.label}
              </button>
            ))}
          </div>

          {/* Composer Form */}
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
                title="Attach reference notes or drafts"
                aria-label="Attach reference files"
                className="cursor-pointer border-2 border-[#1B1C19] bg-[#F5F3EE] p-2.5 text-[#1B1C19] hover:bg-[#EAE8E3]"
              >
                <Paperclip className="h-4 w-4" aria-hidden="true" />
              </button>

              <textarea
                rows={2}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void handleStartGeneration(e);
                  }
                }}
                placeholder="Describe the e-book you want to create..."
                className="flex-1 resize-none border-2 border-[#1B1C19] bg-[#FBF9F4] px-3 py-2 font-sans text-sm text-[#1B1C19] focus:bg-[#FFFFFF] focus:outline-none"
              />

              <button
                type="submit"
                disabled={isGenerating || !prompt.trim()}
                className="press-btn inline-flex cursor-pointer items-center gap-2 border-2 border-[#1B1C19] bg-[#93000B] px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-50"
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

        {/* Right Column: Creator-Friendly Progress & Chapters */}
        <aside className="flex flex-col border-2 border-[#1B1C19] bg-[#FFFFFF] p-4 shadow-[4px_4px_0px_#1B1C19] xl:col-span-4">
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

          <div className="mt-3 space-y-2.5">
            {CREATOR_STAGES.map((stage) => {
              const isDone =
                completedStations.includes(stage.id) &&
                activeStation !== stage.id;
              const isCurrent =
                activeStation === stage.id && (isGenerating || isWaitingHitl);

              return (
                <div
                  key={stage.id}
                  className={`flex items-start gap-2.5 border p-2.5 ${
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
              <div className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#474743]">
                Chapters ({chapters.filter((c) => c.status === "completed").length}/
                {chapters.length})
              </div>
              <div className="max-h-[210px] space-y-1.5 overflow-y-auto">
                {chapters.map((ch) => (
                  <div
                    key={ch.order}
                    className="flex items-center justify-between gap-2 border border-[#1B1C19] bg-[#FBF9F4] px-2.5 py-1.5 text-xs"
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
                        ? "Written"
                        : ch.status === "generating"
                          ? "Writing..."
                          : ch.status === "failed"
                            ? "Issue"
                            : "Queued"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
