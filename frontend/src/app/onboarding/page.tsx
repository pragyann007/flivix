"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import { AuthSession, clearCachedSession, resolveAuthSession } from "@/lib/auth";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { ingestKnowledgeSource } from "@/lib/knowledgeApi";
import { StudioHeader } from "@/components/studio/StudioHeader";

export default function OnboardingPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [session, setSession] = useState<AuthSession | null>(null);
  const [title, setTitle] = useState("");
  const [rawText, setRawText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [processingStage, setProcessingStage] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const verifySession = async () => {
      const active = await resolveAuthSession();
      if (cancelled) return;
      if (!active) {
        router.replace("/login");
        return;
      }
      setSession(active);
    };

    void verifySession();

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
          router.replace("/login");
        }
      });
      unsubscribe = () => subscription.unsubscribe();
    }

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [router]);

  const handleFilesAdded = (fileList: FileList | null) => {
    if (!fileList) return;
    const next = Array.from(fileList);
    setFiles((prev) => [...prev, ...next]);
    setError(null);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;

    if (!rawText.trim() && files.length === 0) {
      setError("Provide raw text/notes or attach at least one PDF, DOCX, or TXT file.");
      return;
    }

    setError(null);
    setSuccessMessage(null);
    setIsSubmitting(true);
    setProcessingStage(
      "Extracting text, splitting into chunks, generating vector embeddings & syncing Digital Persona..."
    );

    const res = await ingestKnowledgeSource({
      title,
      rawText,
      files,
      userId: session.userId,
    });

    if (!res.ok) {
      setIsSubmitting(false);
      setProcessingStage("");
      setError(res.error || "Failed to ingest knowledge source.");
      return;
    }

    const totalChunks = res.created.reduce(
      (sum, item) => sum + (item.chunk_count || 0),
      0
    );
    setSuccessMessage(
      `Ingested ${res.created.length} source(s) (${totalChunks} chunks indexed). Opening Creator Dashboard...`
    );
    setIsSubmitting(false);
    setProcessingStage("");

    window.setTimeout(() => {
      router.push("/dashboard");
    }, 900);
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-[#FBF9F4] flex items-center justify-center font-mono text-xs uppercase tracking-widest text-[#474743]">
        Verifying Studio Session...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF9F4] bg-press-grid text-[#1B1C19] flex flex-col">
      <StudioHeader session={session} />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        {/* Top Onboarding Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 border-b-2 border-[#1B1C19] pb-6 sm:flex-row sm:items-end">
          <div>
            <span className="inline-block border-2 border-[#1B1C19] bg-[#FEF3C7] px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#78350F]">
              STEP 01 · KNOWLEDGE ONBOARDING
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold text-[#1B1C19] sm:text-4xl">
              Create Your Knowledge Base
            </h1>
            <p className="mt-2 max-w-xl font-sans text-sm leading-relaxed text-[#474743]">
              Upload PDFs, DOCX files, TXT notes, or paste raw scripts. Flivix
              chunks and embeds your material and synchronizes your Digital
              Persona.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex shrink-0 items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#00497F] hover:underline"
          >
            <span>Go to Dashboard</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Main Ingestion Card */}
        <form
          onSubmit={handleSubmit}
          className="border-2 border-[#1B1C19] bg-[#FFFFFF] p-6 shadow-[6px_6px_0px_#1B1C19] sm:p-8"
        >
          {/* File Dropzone */}
          <div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#1B1C19]">
                Upload Source Files (PDF, DOCX, TXT)
              </span>
              <span className="font-mono text-[10px] text-[#474743]">
                POST /api/knowledge/ · multipart/form-data
              </span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFilesAdded(e.dataTransfer.files);
              }}
              className={`mt-2 flex flex-col items-center justify-center border-2 border-dashed border-[#1B1C19] px-6 py-8 text-center transition-colors ${
                isDragging ? "bg-[#FEF3C7]" : "bg-[#FBF9F4]"
              }`}
            >
              <div className="flex h-11 w-11 items-center justify-center border-2 border-[#1B1C19] bg-[#FE932C]">
                <Upload className="h-5 w-5 text-[#1B1C19]" aria-hidden="true" />
              </div>
              <p className="mt-3 font-sans text-sm font-semibold text-[#1B1C19]">
                Drop PDF, DOCX, or TXT files here
              </p>
              <p className="mt-1 font-mono text-[11px] text-[#474743]">
                Files are parsed, split into chunks, and stored in your personal
                knowledge pool.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.docx,.txt,application/pdf,text/plain"
                onChange={(e) => handleFilesAdded(e.target.files)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 cursor-pointer border-2 border-[#1B1C19] bg-[#FFFFFF] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1C19] shadow-[2px_2px_0px_#1B1C19] hover:bg-[#F5F3EE]"
              >
                Browse Files
              </button>
            </div>

            {files.length > 0 && (
              <ul className="mt-3 space-y-2">
                {files.map((f, idx) => (
                  <li
                    key={`${f.name}-${idx}`}
                    className="flex items-center justify-between border-2 border-[#1B1C19] bg-[#F5F3EE] px-3.5 py-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText
                        className="h-4 w-4 shrink-0 text-[#00497F]"
                        aria-hidden="true"
                      />
                      <span className="truncate font-mono text-xs font-medium text-[#1B1C19]">
                        {f.name}
                      </span>
                      <span className="font-mono text-[10px] text-[#474743]">
                        ({Math.max(1, Math.round(f.size / 1024))} KB)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      aria-label={`Remove ${f.name}`}
                      className="cursor-pointer p-1 text-[#474743] hover:text-[#93000B]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Divider */}
          <div className="my-7 flex items-center gap-3">
            <div className="h-[2px] flex-1 bg-[#E4E2DD]" />
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#474743]">
              AND / OR PASTE RAW SCRIPT OR NOTES
            </span>
            <div className="h-[2px] flex-1 bg-[#E4E2DD]" />
          </div>

          {/* Title + Raw Text */}
          <div className="space-y-4">
            <div>
              <label
                htmlFor="onboarding-title"
                className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#1B1C19]"
              >
                Source Title (Optional)
              </label>
              <input
                id="onboarding-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Lecture 04 — Hybrid Retrieval & Vector Systems"
                className="mt-1.5 w-full border-2 border-[#1B1C19] bg-[#FBF9F4] px-3.5 py-2.5 font-sans text-sm text-[#1B1C19] placeholder:text-[#474743]/60 focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#93000B]"
              />
            </div>

            <div>
              <label
                htmlFor="onboarding-raw-text"
                className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#1B1C19]"
              >
                Raw Script, Notes, or Rough Ideas
              </label>
              <textarea
                id="onboarding-raw-text"
                rows={6}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste your YouTube script, blog essay, clinical notes, or rough book outline here..."
                className="mt-1.5 w-full border-2 border-[#1B1C19] bg-[#FBF9F4] px-3.5 py-3 font-sans text-sm leading-relaxed text-[#1B1C19] placeholder:text-[#474743]/60 focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#93000B]"
              />
            </div>
          </div>

          {/* Processing / Error / Success Feedback */}
          {isSubmitting && (
            <div className="mt-5 flex items-center gap-3 border-2 border-[#904D00] bg-[#FEF3C7] px-4 py-3 text-[#78350F]">
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
              <span className="font-mono text-xs font-medium">
                {processingStage}
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-5 border-2 border-[#BA1A1A] bg-[#FFDAD6] px-4 py-3 font-sans text-xs font-medium text-[#93000A]"
            >
              {error}
            </div>
          )}

          {successMessage && (
            <div className="mt-5 flex items-center gap-2.5 border-2 border-[#166534] bg-[#DCFCE7] px-4 py-3 font-mono text-xs font-semibold text-[#14532D]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Submit */}
          <div className="mt-7 flex flex-col items-stretch justify-between gap-4 border-t-2 border-[#E4E2DD] pt-6 sm:flex-row sm:items-center">
            <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#474743]">
              USER_ID: {session.userId} · SYNCS DIGITAL PERSONA
            </span>
            <button
              type="submit"
              disabled={isSubmitting}
              className="press-btn inline-flex cursor-pointer items-center justify-center gap-2 border-2 border-[#1B1C19] bg-[#93000B] px-6 py-3 font-sans text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
            >
              <span>
                {isSubmitting
                  ? "Ingesting & Syncing..."
                  : "Ingest & Continue to Dashboard"}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
