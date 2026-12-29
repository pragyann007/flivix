"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Edit3,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AuthSession, clearCachedSession, resolveAuthSession } from "@/lib/auth";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  deleteKnowledgeSource,
  fetchDigitalPersona,
  fetchKnowledgeSources,
  ingestKnowledgeSource,
  KnowledgeSourceItem,
  updateDigitalPersona,
} from "@/lib/knowledgeApi";
import { StudioShell } from "@/components/studio/StudioShell";
import { CreatorAvatar } from "@/components/studio/CreatorAvatar";
import { StudioNavSection } from "@/components/studio/StudioSidebar";
import { EbookStudioWorkspace } from "@/components/studio/EbookStudioWorkspace";

function formatDate(iso?: string): string {
  if (!iso) return "Just now";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getStatusBadgeClass(status: KnowledgeSourceItem["status"]): string {
  switch (status) {
    case "ready":
      return "border-[#166534] bg-[#DCFCE7] text-[#14532D]";
    case "processing":
      return "border-[#904D00] bg-[#FEF3C7] text-[#78350F]";
    case "failed":
      return "border-[#BA1A1A] bg-[#FFDAD6] text-[#93000A]";
    default:
      return "border-[#1B1C19] bg-[#F0EEE9] text-[#474743]";
  }
}

export default function DashboardPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [session, setSession] = useState<AuthSession | null>(null);
  const [activeSection, setActiveSection] =
    useState<StudioNavSection>("ebooks");

  // Knowledge sources state
  const [sources, setSources] = useState<KnowledgeSourceItem[]>([]);
  const [loadingSources, setLoadingSources] = useState(true);
  const [sourcesError, setSourcesError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Quick-add source panel
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newRawText, setNewRawText] = useState("");
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [ingesting, setIngesting] = useState(false);
  const [ingestError, setIngestError] = useState<string | null>(null);

  // Digital Persona state
  const [personaText, setPersonaText] = useState("");
  const [personaDraft, setPersonaDraft] = useState("");
  const [personaSynced, setPersonaSynced] = useState(false);
  const [isEditingPersona, setIsEditingPersona] = useState(false);
  const [savingPersona, setSavingPersona] = useState(false);
  const [personaNotice, setPersonaNotice] = useState<string | null>(null);
  const [totalBooks, setTotalBooks] = useState(0);

  const loadDashboardData = useCallback(async (userId: number) => {
    setLoadingSources(true);
    setSourcesError(null);

    const [sourcesRes, personaRes] = await Promise.all([
      fetchKnowledgeSources(),
      fetchDigitalPersona(userId),
    ]);

    setSources(sourcesRes.results);
    if (sourcesRes.error) {
      setSourcesError(sourcesRes.error);
    }

    setPersonaText(personaRes.current_persona);
    setPersonaDraft(personaRes.current_persona);
    setPersonaSynced(personaRes.syncedFromBackend);
    setLoadingSources(false);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const verifyAndLoad = async () => {
      const active = await resolveAuthSession();
      if (cancelled) return;
      if (!active) {
        router.replace("/login");
        return;
      }
      setSession(active);
      void loadDashboardData(active.userId);
    };

    void verifyAndLoad();

    let unsubscribe: (() => void) | undefined;
    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient();
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event) => {
        if (cancelled) return;
        if (event === "SIGNED_OUT") {
          clearCachedSession();
          setSession(null);
          setSources([]);
          setPersonaText("");
          setPersonaDraft("");
          router.replace("/login");
        }
      });
      unsubscribe = () => subscription.unsubscribe();
    }

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [router, loadDashboardData]);

  const filteredSources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sources;
    return sources.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.source_type.toLowerCase().includes(q) ||
        s.status.toLowerCase().includes(q)
    );
  }, [sources, searchQuery]);

  const totalChunks = useMemo(
    () => sources.reduce((sum, s) => sum + (s.chunk_count || 0), 0),
    [sources]
  );

  const handleSavePersona = async () => {
    if (!session) return;
    setSavingPersona(true);
    setPersonaNotice(null);

    const res = await updateDigitalPersona(personaDraft, session.userId);
    setSavingPersona(false);

    if (!res.ok) {
      setPersonaNotice(res.error || "Could not update Digital Persona.");
      return;
    }

    setPersonaText(personaDraft.trim());
    setPersonaSynced(res.syncedFromBackend);
    setIsEditingPersona(false);
    setPersonaNotice(
      res.syncedFromBackend
        ? "Digital Persona saved to backend."
        : "Digital Persona saved in studio session."
    );
  };

  const handleQuickIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    if (!newRawText.trim() && newFiles.length === 0) {
      setIngestError("Provide raw text or attach at least one file.");
      return;
    }

    setIngesting(true);
    setIngestError(null);

    const res = await ingestKnowledgeSource({
      title: newTitle,
      rawText: newRawText,
      files: newFiles,
      userId: session.userId,
    });

    setIngesting(false);

    if (!res.ok) {
      setIngestError(res.error || "Failed to ingest source.");
      return;
    }

    setNewTitle("");
    setNewRawText("");
    setNewFiles([]);
    setShowAddForm(false);
    setActionFeedback(`Ingested ${res.created.length} new source(s).`);
    await loadDashboardData(session.userId);
  };

  const handleDeleteSource = async (id: number) => {
    setActionFeedback(null);
    const res = await deleteKnowledgeSource(id);
    if (!res.ok) {
      setActionFeedback(res.error || "Could not delete source.");
      return;
    }
    setSources((prev) => prev.filter((s) => s.id !== id));
    setActionFeedback(`Deleted source #${id}.`);
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-[#FBF9F4] flex items-center justify-center font-mono text-xs uppercase tracking-widest text-[#474743]">
        Verifying Studio Session...
      </div>
    );
  }

  return (
    <StudioShell
      key={session.userId}
      session={session}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      totalSources={sources.length}
      totalChunks={totalChunks}
      totalBooks={totalBooks}
      personaSynced={personaSynced}
      onQuickAddSource={() => {
        setActiveSection("knowledge");
        setShowAddForm(true);
        setIngestError(null);
      }}
    >
      <div className="w-full">
        {/* SECTION 03 / LIBRARY / READER: Interactive E-book Studio */}
        {(activeSection === "ebooks" ||
          activeSection === "library" ||
          activeSection === "reader") && (
          <EbookStudioWorkspace
            activeView={
              activeSection === "library"
                ? "library"
                : activeSection === "reader"
                  ? "reader"
                  : "studio"
            }
            onChangeView={(view) =>
              setActiveSection(
                view === "library"
                  ? "library"
                  : view === "reader"
                    ? "reader"
                    : "ebooks"
              )
            }
            onBooksCountChange={setTotalBooks}
          />
        )}

        {/* SECTION 01: Focused Knowledge Base View */}
        {activeSection === "knowledge" && (
          <section className="border-2 border-[#1B1C19] bg-[#FFFFFF] p-6 shadow-[4px_4px_0px_#1B1C19]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#E4E2DD] pb-4">
              <div>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#93000B]">
                  GET / POST /api/knowledge/
                </span>
                <h1 className="mt-0.5 font-display text-2xl font-bold text-[#1B1C19]">
                  Live Knowledge Pool
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/onboarding"
                  className="inline-flex items-center gap-1.5 border-2 border-[#1B1C19] bg-[#F5F3EE] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase text-[#1B1C19] hover:bg-[#EAE8E3]"
                >
                  <span>Onboarding</span>
                </Link>

                <button
                  type="button"
                  onClick={() => void loadDashboardData(session.userId)}
                  className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#1B1C19] bg-[#F5F3EE] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase text-[#1B1C19] hover:bg-[#EAE8E3]"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${
                      loadingSources ? "animate-spin" : ""
                    }`}
                    aria-hidden="true"
                  />
                  <span>Refresh</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm((v) => !v);
                    setIngestError(null);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#1B1C19] bg-[#1B1C19] px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase text-[#FBF9F4] hover:bg-[#93000B]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{showAddForm ? "Close" : "Quick Add Source"}</span>
                </button>
              </div>
            </div>

            {showAddForm && (
              <form
                onSubmit={handleQuickIngest}
                className="mt-5 border-2 border-[#1B1C19] bg-[#FBF9F4] p-5"
              >
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#93000B]">
                  INGEST NEW KNOWLEDGE SOURCE
                </div>

                <div className="mt-3 space-y-3">
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Source title (optional)"
                    className="w-full border-2 border-[#1B1C19] bg-[#FFFFFF] px-3 py-2 font-sans text-sm text-[#1B1C19] focus:outline-none focus:ring-2 focus:ring-[#93000B]"
                  />
                  <textarea
                    rows={4}
                    value={newRawText}
                    onChange={(e) => setNewRawText(e.target.value)}
                    placeholder="Paste raw script, notes, or markdown..."
                    className="w-full border-2 border-[#1B1C19] bg-[#FFFFFF] px-3 py-2 font-sans text-sm text-[#1B1C19] focus:outline-none focus:ring-2 focus:ring-[#93000B]"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept=".pdf,.docx,.txt,application/pdf,text/plain"
                      onChange={(e) => {
                        if (e.target.files) {
                          setNewFiles(Array.from(e.target.files));
                        }
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-2 border-2 border-[#1B1C19] bg-[#FFFFFF] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase text-[#1B1C19]"
                    >
                      <Upload className="h-3.5 w-3.5 text-[#904D00]" />
                      <span>
                        {newFiles.length > 0
                          ? `${newFiles.length} file(s) selected`
                          : "Attach PDF / DOCX / TXT"}
                      </span>
                    </button>

                    <button
                      type="submit"
                      disabled={ingesting}
                      className="press-btn inline-flex cursor-pointer items-center gap-2 border-2 border-[#1B1C19] bg-[#93000B] px-4 py-2 font-mono text-xs font-semibold uppercase text-white hover:bg-[#B91C1C]"
                    >
                      {ingesting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      <span>{ingesting ? "Ingesting..." : "Ingest Source"}</span>
                    </button>
                  </div>

                  {newFiles.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {newFiles.map((f, i) => (
                        <span
                          key={`${f.name}-${i}`}
                          className="inline-flex items-center gap-1.5 border border-[#1B1C19] bg-[#FFFFFF] px-2 py-1 font-mono text-[10px]"
                        >
                          {f.name}
                          <button
                            type="button"
                            onClick={() =>
                              setNewFiles((prev) =>
                                prev.filter((_, idx) => idx !== i)
                              )
                            }
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {ingestError && (
                    <div className="border border-[#BA1A1A] bg-[#FFDAD6] px-3 py-2 font-sans text-xs text-[#93000A]">
                      {ingestError}
                    </div>
                  )}
                </div>
              </form>
            )}

            <div className="mt-5 relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#474743]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter sources by title, type, or status..."
                className="w-full border-2 border-[#1B1C19] bg-[#FBF9F4] py-2 pl-9 pr-3 font-sans text-sm text-[#1B1C19] placeholder:text-[#474743]/70 focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            {actionFeedback && (
              <div className="mt-4 border-2 border-[#1B1C19] bg-[#FEF3C7] px-3.5 py-2 font-mono text-xs text-[#78350F]">
                {actionFeedback}
              </div>
            )}

            {sourcesError && (
              <div className="mt-4 border-2 border-[#BA1A1A] bg-[#FFDAD6] px-4 py-3 font-sans text-xs text-[#93000A]">
                <div className="font-mono font-semibold uppercase">
                  API Connection Notice
                </div>
                <div className="mt-1">{sourcesError}</div>
              </div>
            )}

            <div className="mt-5 space-y-3">
              {loadingSources ? (
                <div className="flex items-center justify-center gap-2 border-2 border-[#1B1C19] bg-[#FBF9F4] py-12 font-mono text-xs uppercase text-[#474743]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Loading Knowledge Sources...</span>
                </div>
              ) : filteredSources.length === 0 ? (
                <div className="border-2 border-dashed border-[#1B1C19] bg-[#FBF9F4] px-6 py-10 text-center">
                  <p className="font-display text-lg font-bold text-[#1B1C19]">
                    No knowledge sources found.
                  </p>
                  <p className="mt-1 font-sans text-xs text-[#474743]">
                    Add a PDF, DOCX, TXT file, or raw notes to start building
                    your knowledge pool.
                  </p>
                </div>
              ) : (
                filteredSources.map((src) => (
                  <article
                    key={src.id}
                    className="flex flex-col justify-between gap-3 border-2 border-[#1B1C19] bg-[#FBF9F4] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[#1B1C19] bg-[#FFFFFF]">
                        <FileText
                          className="h-4 w-4 text-[#1B1C19]"
                          aria-hidden="true"
                        />
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate font-sans text-sm font-semibold text-[#1B1C19]">
                          {src.title || `Source #${src.id}`}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-[#474743]">
                          <span>source_type: &quot;{src.source_type}&quot;</span>
                          <span>·</span>
                          <span>{formatDate(src.created_at)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="border border-[#1B1C19] bg-[#EAE8E3] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-[#1B1C19]">
                        {src.chunk_count} CHUNKS
                      </span>
                      <span
                        className={`rounded-[2px] border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase ${getStatusBadgeClass(
                          src.status
                        )}`}
                      >
                        {src.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleDeleteSource(src.id)}
                        aria-label={`Delete source ${src.title}`}
                        title="Delete source"
                        className="cursor-pointer border border-[#1B1C19] bg-[#FFFFFF] p-1.5 text-[#474743] hover:bg-[#FFDAD6] hover:text-[#93000A]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        )}

        {/* SECTION 02: Focused Digital Persona View */}
        {activeSection === "persona" && (
          <section className="mx-auto max-w-2xl border-2 border-[#1B1C19] bg-[#FFFFFF] p-6 shadow-[4px_4px_0px_#1B1C19]">
            <div className="flex items-start justify-between gap-4 border-b-2 border-[#E4E2DD] pb-5">
              <div className="flex items-center gap-4">
                <CreatorAvatar
                  username={session.username}
                  avatarUrl={session.avatarUrl}
                  sizeClass="h-14 w-14 shadow-[3px_3px_0px_#1B1C19]"
                  textClass="text-2xl"
                  bgClass="bg-[#93000B] text-white"
                />
                <div>
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#904D00]">
                    PRESS IMPRINT · ID #{session.userId}
                  </div>
                  <h1 className="mt-0.5 font-display text-2xl font-bold text-[#1B1C19]">
                    {session.username}
                  </h1>
                  <p className="font-mono text-[11px] text-[#474743]">
                    {session.email || session.role}
                  </p>
                </div>
              </div>
              <span className="rounded-[2px] border border-[#166534] bg-[#DCFCE7] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#14532D]">
                ACTIVE
              </span>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#00497F]">
                  YOUR WRITING VOICE &amp; STYLE
                </span>
                {!isEditingPersona && (
                  <button
                    type="button"
                    onClick={() => {
                      setPersonaDraft(personaText);
                      setIsEditingPersona(true);
                      setPersonaNotice(null);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 border border-[#1B1C19] bg-[#F5F3EE] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#1B1C19] hover:bg-[#FEF3C7]"
                  >
                    <Edit3 className="h-3 w-3" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                )}
              </div>

              {isEditingPersona ? (
                <div className="mt-3 space-y-3">
                  <textarea
                    rows={6}
                    value={personaDraft}
                    onChange={(e) => setPersonaDraft(e.target.value)}
                    className="w-full border-2 border-[#1B1C19] bg-[#FBF9F4] p-3 font-sans text-sm leading-relaxed text-[#1B1C19] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#93000B]"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingPersona(false)}
                      className="cursor-pointer border-2 border-[#1B1C19] bg-[#F5F3EE] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase text-[#1B1C19]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={savingPersona}
                      onClick={handleSavePersona}
                      className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#1B1C19] bg-[#93000B] px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase text-white shadow-[2px_2px_0px_#1B1C19] hover:bg-[#B91C1C]"
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{savingPersona ? "Saving..." : "Save Voice"}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 border-2 border-[#1B1C19] border-l-4 border-l-[#00497F] bg-[#FBF9F4] p-4">
                  <p className="font-sans text-sm leading-relaxed text-[#1B1C19]">
                    {personaText}
                  </p>
                </div>
              )}

              {personaNotice && (
                <div className="mt-3 border border-[#1B1C19] bg-[#FEF3C7] px-3 py-2 font-mono text-[11px] text-[#78350F]">
                  {personaNotice}
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </StudioShell>
  );
}
