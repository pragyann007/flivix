"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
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
  EbookStepEvent,
  HitlDecisionPayload,
  HitlInterruptPayload,
  HitlRequiredEvent,
  RoomJoinedEvent,
  startEbookGeneration,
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

const QUICK_PROMPTS = [
  {
    label: "System Design Field Guide",
    prompt:
      "Write a practical field guide on designing resilient distributed systems, covering backpressure, idempotency, and failure recovery.",
    pages: 18,
  },
  {
    label: "Founder Engineering Playbook",
    prompt:
      "Create a concise engineering playbook for early-stage technical founders shipping fast without accumulating fatal architecture debt.",
    pages: 14,
  },
  {
    label: "AI Agents in Production",
    prompt:
      "Author a hands-on handbook on building deterministic, observable multi-step AI workflows with human-in-the-loop checkpoints.",
    pages: 20,
  },
];

function nowTime(): string {
  return new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function describeStationArrival(station: WorkflowStationId): {
  badge: string;
  text: string;
} {
  switch (station) {
    case "research":
      return {
        badge: "RESEARCH ARCHIVE",
        text: "Our archivist is mining your Digital Persona and Knowledge Pool for your strongest angles and excerpts.",
      };
    case "blueprint":
      return {
        badge: "EDITORIAL BLUEPRINT ROOM",
        text: "Architecting your chapter-by-chapter blueprint and balancing the page budget.",
      };
    case "proofing":
      return {
        badge: "PROOFING & APPROVAL DESK",
        text: "The outline proof is on the desk! Review the chapters below and approve or request revisions.",
      };
    case "pressroom":
      return {
        badge: "TYPESETTING & PRESSROOM",
        text: "Heading to the pressroom to assemble and finalize your edition.",
      };
    default:
      return {
        badge: "BRIEFING DESK",
        text: "Brief logged at the intake desk. Preparing the pressroom run.",
      };
  }
}

export function EbookStudioWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Socket.IO connection & live event log
  const [socketConnected, setSocketConnected] = useState(false);
  const [socketId, setSocketId] = useState<string | undefined>(undefined);
  const [socketEvents, setSocketEvents] = useState<
    Array<{ id: string; event: string; summary: string; time: string }>
  >([]);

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

  // HITL payload & decision state
  const [hitlPayload, setHitlPayload] = useState<HitlInterruptPayload | null>(
    null
  );
  const [showRevisionInput, setShowRevisionInput] = useState(false);
  const [revisionFeedback, setRevisionFeedback] = useState("");
  const [hitlSubmittedDecision, setHitlSubmittedDecision] =
    useState<HitlDecisionPayload | null>(null);

  // Chat messages & composer state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      sender: "press",
      badge: "PRESS MANAGER",
      text: "Welcome to the Flivix Pressroom! Pitch your book idea below, pick a target page count, and watch the Press Manager walk your manuscript through each station.",
      timestamp: nowTime(),
    },
  ]);
  const [prompt, setPrompt] = useState("");
  const [title, setTitle] = useState("");
  const [desiredPages, setDesiredPages] = useState<number>(12);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const appendMessage = (msg: Omit<ChatMessage, "id" | "timestamp">) => {
    setMessages((prev) => [
      ...prev,
      {
        ...msg,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: nowTime(),
      },
    ]);
  };

  const logSocketEvent = (event: string, summary: string) => {
    setSocketEvents((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        event,
        summary,
        time: nowTime(),
      },
      ...prev.slice(0, 14),
    ]);
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, hitlPayload]);

  // Continuous Socket.IO listener using the single reusable client instance
  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => {
      setSocketConnected(true);
      setSocketId(socket.id);
      logSocketEvent("connect", `Connected (${socket.id})`);
    };

    const onDisconnect = (reason: string) => {
      setSocketConnected(false);
      setSocketId(undefined);
      logSocketEvent("disconnect", reason);
    };

    const onWelcome = (data: { msg?: string }) => {
      logSocketEvent("welcome", data?.msg || "Connected to Django Socket");
    };

    const onRoomJoined = (data: RoomJoinedEvent) => {
      logSocketEvent(
        "room_joined",
        `Joined room_${data.ebook_id} (${data.status})`
      );
    };

    const onEbookStep = (data: EbookStepEvent) => {
      const nextStation = mapBackendNodeToStation(data.node);
      logSocketEvent(
        "ebook_step",
        `Ebook #${data.ebook_id} · ${describeStationArrival(nextStation).badge} (${data.status})`
      );

      setActiveStation((prev) => {
        if (prev !== nextStation) {
          setCompletedStations((done) =>
            done.includes(prev) ? done : [...done, prev]
          );
        }
        return nextStation;
      });

      const arrival = describeStationArrival(nextStation);
      appendMessage({
        sender: "press",
        badge: arrival.badge,
        text: arrival.text,
      });
    };

    const onHitlRequired = (data: HitlRequiredEvent) => {
      logSocketEvent(
        "hitl_required",
        `Ebook #${data.ebook_id} · ${data.payload?.stage || "outline_approval"}`
      );

      setActiveStation((prev) => {
        setCompletedStations((done) =>
          done.includes(prev) ? done : [...done, prev]
        );
        return "proofing";
      });
      setIsGenerating(false);
      setIsWaitingHitl(true);
      setHitlSubmittedDecision(null);
      setShowRevisionInput(false);
      setHitlPayload(data.payload);

      const arrival = describeStationArrival("proofing");
      appendMessage({
        sender: "press",
        badge: arrival.badge,
        text: `Proof ready for "${data.payload?.title || `Ebook #${data.ebook_id}`}". Inspect the outline below and approve or request revisions.`,
      });
    };

    const onEbookCompleted = (data: EbookCompletedEvent) => {
      logSocketEvent(
        "ebook_completed",
        `Ebook #${data.ebook_id} · ${data.status}`
      );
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
      setIsCompleted(true);

      appendMessage({
        sender: "press",
        badge: "EDITION COMPLETE",
        text: `Press run finished for Ebook #${data.ebook_id}! All stations completed.`,
      });
    };

    if (socket.connected) {
      onConnect();
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("welcome", onWelcome);
    socket.on("room_joined", onRoomJoined);
    socket.on("ebook_step", onEbookStep);
    socket.on("hitl_required", onHitlRequired);
    socket.on("ebook_completed", onEbookCompleted);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("welcome", onWelcome);
      socket.off("room_joined", onRoomJoined);
      socket.off("ebook_step", onEbookStep);
      socket.off("hitl_required", onHitlRequired);
      socket.off("ebook_completed", onEbookCompleted);
    };
  }, []);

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
    setActiveStation("briefing");
    setCompletedStations([]);

    const socket = getSocket();

    appendMessage({
      sender: "user",
      badge: `${desiredPages} PAGES`,
      text: title.trim()
        ? `${title.trim()} — ${trimmedPrompt}`
        : trimmedPrompt,
    });

    // Emit start event alongside the POST request
    if (socket.connected) {
      socket.emit("ebook_start", {
        prompt: trimmedPrompt,
        title: title.trim() || undefined,
        desired_pages: desiredPages,
        socket_id: socket.id,
      });
      logSocketEvent("emit:ebook_start", "Dispatched start event");
    }

    const res = await startEbookGeneration({
      prompt: trimmedPrompt,
      title: title.trim() || undefined,
      desiredPages,
      socketId: socket.id,
      files: attachedFiles,
    });

    if (!res.ok || !res.ebook_id) {
      setIsGenerating(false);
      setSubmitError(res.error || "Could not start e-book generation.");
      appendMessage({
        sender: "system",
        badge: "ERROR",
        text: res.error || "Could not start e-book generation.",
      });
      return;
    }

    setActiveEbookId(res.ebook_id);
    setPrompt("");
    setTitle("");
    setAttachedFiles([]);

    // Join the ebook-specific Socket.IO room
    socket.emit("join_ebook_room", { ebook_id: res.ebook_id });
    logSocketEvent("emit:join_ebook_room", `room_${res.ebook_id}`);

    appendMessage({
      sender: "press",
      badge: "BRIEFING DESK",
      text: `Manuscript #${res.ebook_id} queued! Listening on live pressroom channel for updates.`,
    });
  };

  const handleHitlDecision = (decision: HitlDecisionPayload) => {
    if (!hitlPayload) return;
    const socket = getSocket();

    setHitlSubmittedDecision(decision);
    setIsWaitingHitl(false);

    // Emit decision payload matching backend human_feedback_node schema
    socket.emit("hitl_response", {
      ebook_id: hitlPayload.ebook_id,
      ...decision,
    });
    logSocketEvent(
      "emit:hitl_response",
      "approved" in decision ? "approved: true" : "revise: true"
    );

    if ("revise" in decision) {
      setActiveStation("blueprint");
      setIsGenerating(true);
      appendMessage({
        sender: "user",
        badge: "REVISION REQUESTED",
        text: decision.feedback
          ? `Revise outline: "${decision.feedback}"`
          : "Requested outline revision.",
      });
      appendMessage({
        sender: "press",
        badge: "EDITORIAL BLUEPRINT ROOM",
        text: "Sending the Press Manager back to the Editorial Blueprint Room with your revision notes.",
      });
    } else {
      setCompletedStations((done) =>
        done.includes("proofing") ? done : [...done, "proofing"]
      );
      setActiveStation("pressroom");
      appendMessage({
        sender: "user",
        badge: "OUTLINE APPROVED",
        text: "Approved outline! Proceed to chapter drafting & typesetting.",
      });
      appendMessage({
        sender: "press",
        badge: "TYPESETTING & PRESSROOM",
        text: "Approval recorded (payload: { approved: true }). Press Manager has moved to the Typesetting & Pressroom.",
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
            POST /api/ebooks/ · LIVE SOCKET STUDIO
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#1B1C19] sm:text-3xl">
            Interactive E-book Pressroom
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeEbookId && (
            <span className="border-2 border-[#1B1C19] bg-[#FFFFFF] px-3 py-1.5 font-mono text-[11px] font-semibold text-[#1B1C19]">
              EBOOK #{activeEbookId}
            </span>
          )}
          <div
            className={`inline-flex items-center gap-2 border-2 border-[#1B1C19] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase ${
              socketConnected
                ? "bg-[#DCFCE7] text-[#14532D]"
                : "bg-[#FFDAD6] text-[#93000A]"
            }`}
          >
            {socketConnected ? (
              <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{socketConnected ? "Socket Live" : "Reconnecting..."}</span>
          </div>
        </div>
      </div>

      {/* Live Gamified Coordinate-Based Workflow Map */}
      <WorkflowMap
        activeStation={activeStation}
        completedStations={completedStations}
        isWaitingHitl={isWaitingHitl}
        isCompleted={isCompleted}
      />

      {/* Interactive Chat + Live Event Feed Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Main Interactive Chat & HITL Column */}
        <section className="flex flex-col border-2 border-[#1B1C19] bg-[#FFFFFF] shadow-[4px_4px_0px_#1B1C19] xl:col-span-8">
          {/* Chat Header */}
          <div className="flex items-center justify-between border-b-2 border-[#1B1C19] bg-[#F5F3EE] px-4 py-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#93000B]" aria-hidden="true" />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1C19]">
                Editorial Chat &amp; Proofing Desk
              </span>
            </div>
            <span className="font-mono text-[10px] text-[#474743]">
              {isWaitingHitl
                ? "ACTION REQUIRED"
                : isGenerating
                  ? "GENERATING..."
                  : "READY FOR BRIEF"}
            </span>
          </div>

          {/* Chat Timeline */}
          <div className="max-h-[430px] min-h-[260px] flex-1 space-y-3 overflow-y-auto bg-[#FBF9F4] p-4">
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
                      {m.badge || (m.sender === "user" ? "CREATOR" : "PRESS")}
                    </span>
                    <span>{m.timestamp}</span>
                  </div>
                  <p className="font-sans text-sm leading-relaxed">{m.text}</p>
                </div>
              </div>
            ))}

            {/* Dynamic HITL Outline Approval Card */}
            {hitlPayload && (
              <div className="border-2 border-[#1B1C19] bg-[#FFFFFF] p-5 shadow-[4px_4px_0px_#904D00]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#E4E2DD] pb-3">
                  <div>
                    <span className="inline-block border border-[#904D00] bg-[#FEF3C7] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#78350F]">
                      HUMAN-IN-THE-LOOP · {hitlPayload.stage}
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
                      {totalOutlinePages} Est. Pages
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

                {/* HITL Actions */}
                {hitlSubmittedDecision ? (
                  <div className="mt-4 border-2 border-[#166534] bg-[#DCFCE7] px-3.5 py-2.5 font-mono text-xs text-[#14532D]">
                    Decision submitted:{" "}
                    {JSON.stringify(hitlSubmittedDecision)}
                  </div>
                ) : (
                  <div className="mt-4 space-y-3 border-t-2 border-[#E4E2DD] pt-4">
                    {showRevisionInput && (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={revisionFeedback}
                          onChange={(e) => setRevisionFeedback(e.target.value)}
                          placeholder="What should the Editorial Blueprint Room change?"
                          className="w-full border-2 border-[#1B1C19] bg-[#FBF9F4] p-2.5 font-sans text-xs text-[#1B1C19] focus:bg-[#FFFFFF] focus:outline-none"
                        />
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2.5">
                      {!showRevisionInput ? (
                        <button
                          type="button"
                          onClick={() => setShowRevisionInput(true)}
                          className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#1B1C19] bg-[#F5F3EE] px-3.5 py-2 font-mono text-xs font-semibold uppercase text-[#1B1C19] hover:bg-[#FEF3C7]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Request Revision</span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setShowRevisionInput(false)}
                            className="cursor-pointer border-2 border-[#1B1C19] bg-[#F5F3EE] px-3 py-2 font-mono text-xs font-semibold uppercase text-[#1B1C19]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleHitlDecision({
                                revise: true,
                                feedback: revisionFeedback.trim() || undefined,
                              })
                            }
                            className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#1B1C19] bg-[#00497F] px-3.5 py-2 font-mono text-xs font-semibold uppercase text-white"
                          >
                            <RotateCcw
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Send Revision</span>
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => handleHitlDecision({ approved: true })}
                        className="press-btn inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#1B1C19] bg-[#166534] px-4 py-2 font-mono text-xs font-semibold uppercase text-white hover:bg-[#15803D]"
                      >
                        <CheckCircle2
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        <span>Approve Outline</span>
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
              TRY:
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
                placeholder="Optional working title..."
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
              <div className="mb-2.5 border border-[#BA1A1A] bg-[#FFDAD6] px-3 py-1.5 font-mono text-[11px] text-[#93000A]">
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
                title="Attach source files"
                aria-label="Attach source files"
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
                placeholder="Describe the e-book you want to press..."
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
                <span>{isGenerating ? "Running" : "Press"}</span>
              </button>
            </div>
          </form>
        </section>

        {/* Right Column: Live Socket Event Stream */}
        <aside className="flex flex-col border-2 border-[#1B1C19] bg-[#FFFFFF] p-4 shadow-[4px_4px_0px_#1B1C19] xl:col-span-4">
          <div className="flex items-center justify-between border-b-2 border-[#E4E2DD] pb-3">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#00497F]" aria-hidden="true" />
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1C19]">
                Live Socket Feed
              </h2>
            </div>
            <span className="font-mono text-[10px] text-[#474743]">
              {socketId ? `SID:${socketId.slice(0, 6)}` : "OFFLINE"}
            </span>
          </div>

          <div className="mt-3 flex-1 space-y-2 overflow-y-auto max-h-[460px]">
            {socketEvents.length === 0 ? (
              <div className="border border-dashed border-[#1B1C19] bg-[#FBF9F4] p-4 text-center font-mono text-[11px] text-[#474743]">
                Waiting for Socket.IO events...
              </div>
            ) : (
              socketEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="border border-[#1B1C19] bg-[#FBF9F4] p-2.5 font-mono text-[10px]"
                >
                  <div className="flex items-center justify-between text-[#93000B]">
                    <span className="font-bold uppercase">{ev.event}</span>
                    <span className="text-[#474743]">{ev.time}</span>
                  </div>
                  <div className="mt-1 text-[#1B1C19]">{ev.summary}</div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
