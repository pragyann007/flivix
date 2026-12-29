"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Download, FileText, Loader2 } from "lucide-react";
import { resolveAuthSession } from "@/lib/auth";
import { downloadEbookPdf, fetchEbookPdfBlob } from "@/lib/ebookApi";

export function FullPagePdfViewerClient() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const ebookId = Number(searchParams.get("id"));
  const themeIdParam = searchParams.get("theme_id");
  const themeId = themeIdParam ? Number(themeIdParam) : null;
  const templateKey = searchParams.get("template_key");

  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let activeUrl: string | null = null;

    const load = async () => {
      const session = await resolveAuthSession();
      if (cancelled) return;
      if (!session) {
        router.replace("/login");
        return;
      }

      if (!ebookId || Number.isNaN(ebookId)) {
        setError("Invalid book ID.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      const res = await fetchEbookPdfBlob(ebookId, themeId, templateKey);
      if (cancelled) {
        if (res.blobUrl) window.URL.revokeObjectURL(res.blobUrl);
        return;
      }

      setLoading(false);
      if (!res.ok || !res.blobUrl) {
        setError(res.error || "Could not render PDF.");
        return;
      }

      activeUrl = res.blobUrl;
      setBlobUrl(res.blobUrl);
    };

    void load();

    return () => {
      cancelled = true;
      if (activeUrl) {
        window.URL.revokeObjectURL(activeUrl);
      }
    };
  }, [ebookId, themeId, templateKey, router]);

  const handleDownload = async () => {
    if (downloading || !ebookId) return;
    setDownloading(true);
    await downloadEbookPdf(ebookId, themeId, templateKey, `flivix_book_${ebookId}.pdf`);
    setDownloading(false);
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#1B1C19] text-[#FBF9F4]">
      <header className="flex h-14 shrink-0 items-center justify-between border-b-2 border-[#474743] bg-[#131411] px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 border border-[#474743] bg-[#1B1C19] px-3 py-1.5 font-mono text-xs font-semibold uppercase text-[#FBF9F4] transition-colors hover:border-[#FBF9F4]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Studio</span>
          </Link>

          <div className="hidden items-center gap-2 sm:flex">
            <FileText className="h-4 w-4 text-[#FE932C]" aria-hidden="true" />
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#E4E2DD]">
              Book #{ebookId || "—"} · Full PDF View
            </span>
            {templateKey && (
              <span className="border border-[#474743] bg-[#1B1C19] px-2 py-0.5 font-mono text-[10px] uppercase text-[#ACABA7]">
                {templateKey}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleDownload()}
          disabled={downloading || loading || !!error}
          className="inline-flex cursor-pointer items-center gap-2 border border-[#FBF9F4] bg-[#93000B] px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-50"
        >
          {downloading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{downloading ? "Downloading..." : "Download PDF"}</span>
        </button>
      </header>

      <main className="relative flex flex-1 flex-col bg-[#2B2D28]">
        {loading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-[#FE932C]" />
            <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#FBF9F4]">
              Generating Full-Page PDF...
            </div>
            <p className="font-sans text-xs text-[#ACABA7]">
              Preparing your print-ready edition
            </p>
          </div>
        ) : error ? (
          <div className="m-auto max-w-md border-2 border-[#BA1A1A] bg-[#FFDAD6] p-6 text-center text-[#93000A]">
            <p className="font-sans text-sm font-semibold">{error}</p>
            <Link
              href="/dashboard"
              className="mt-4 inline-block border-2 border-[#1B1C19] bg-[#FFFFFF] px-4 py-2 font-mono text-xs font-bold uppercase text-[#1B1C19]"
            >
              Return to Dashboard
            </Link>
          </div>
        ) : (
          blobUrl && (
            <iframe
              src={blobUrl}
              title={`Full PDF for Book #${ebookId}`}
              className="h-full w-full flex-1 border-0"
            />
          )
        )}
      </main>
    </div>
  );
}
