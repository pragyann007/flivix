"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  Download,
  ExternalLink,
  Eye,
  Loader2,
  Palette,
  RotateCcw,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  downloadEbookPdf,
  EbookThemeItem,
  fetchEbookPreviewHtml,
  fetchEbookThemes,
} from "@/lib/ebookApi";

const TEMPLATE_LAYOUTS = [
  { key: "minimalist", label: "Minimalist" },
  { key: "editorial", label: "Editorial" },
  { key: "technical", label: "Technical" },
  { key: "atelier", label: "Atelier" },
  { key: "noir", label: "Noir" },
  { key: "academic", label: "Academic" },
  { key: "nordic", label: "Nordic" },
];

interface EbookReaderThemeStudioProps {
  ebookId: number;
  ebookTitle: string;
  onBackToStudio: () => void;
}

export function EbookReaderThemeStudio({
  ebookId,
  ebookTitle,
  onBackToStudio,
}: EbookReaderThemeStudioProps) {
  const [themes, setThemes] = useState<EbookThemeItem[]>([]);
  const [themesError, setThemesError] = useState<string | null>(null);
  const [usingFallbackThemes, setUsingFallbackThemes] = useState(false);
  const [includeCrossBook, setIncludeCrossBook] = useState(false);
  const [loadingThemes, setLoadingThemes] = useState(true);
  const [selectedThemeId, setSelectedThemeId] = useState<number | null>(null);
  const [selectedTemplateKey, setSelectedTemplateKey] = useState<string>("minimalist");

  const [previewHtml, setPreviewHtml] = useState<string>("");
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [zoom, setZoom] = useState<number>(100);

  const loadThemes = useCallback(
    async (crossBook: boolean) => {
      setLoadingThemes(true);
      setThemesError(null);
      setUsingFallbackThemes(false);

      let res = await fetchEbookThemes(ebookId, crossBook);
      if (res.ok && res.themes.length === 0 && !crossBook) {
        const fallback = await fetchEbookThemes(ebookId, true);
        if (fallback.ok && fallback.themes.length > 0) {
          res = fallback;
          setUsingFallbackThemes(true);
        }
      }

      setLoadingThemes(false);

      if (!res.ok) {
        setThemesError(res.error || "Could not load themes.");
        return;
      }

      setThemes(res.themes);
      if (res.themes.length > 0) {
        setSelectedThemeId((prev) => {
          if (prev && res.themes.some((t) => t.id === prev)) return prev;
          const prior = res.themes.find((t) => t.is_prior) ?? res.themes[0];
          setSelectedTemplateKey(prior.template_key || "minimalist");
          return prior.id;
        });
      }
    },
    [ebookId]
  );

  useEffect(() => {
    void loadThemes(includeCrossBook);
  }, [includeCrossBook, loadThemes]);

  const loadPreview = useCallback(
    async (themeId: number | null, templateKey: string) => {
      setLoadingPreview(true);
      setPreviewError(null);
      const res = await fetchEbookPreviewHtml(ebookId, themeId, templateKey);
      setLoadingPreview(false);
      if (res.ok && res.html) {
        setPreviewHtml(res.html);
      } else {
        setPreviewError(res.error || "Could not load book preview.");
      }
    },
    [ebookId]
  );

  useEffect(() => {
    void loadPreview(selectedThemeId, selectedTemplateKey);
  }, [selectedThemeId, selectedTemplateKey, loadPreview]);

  const activeTheme = themes.find((t) => t.id === selectedThemeId) || null;

  const handleDownload = async () => {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    const safeTitle = (ebookTitle || `flivix_book_${ebookId}`)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    await downloadEbookPdf(
      ebookId,
      selectedThemeId,
      selectedTemplateKey,
      `${safeTitle || `ebook_${ebookId}`}.pdf`
    );
    setDownloadingPdf(false);
  };

  return (
    <div className="space-y-5">
      {/* Top Reader Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-[#1B1C19] bg-[#FFFFFF] p-4 shadow-[4px_4px_0px_#1B1C19]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToStudio}
            className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#1B1C19] bg-[#F5F3EE] px-3 py-2 font-mono text-xs font-semibold uppercase text-[#1B1C19] transition-colors hover:bg-[#EAE8E3]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Studio</span>
          </button>
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#166534]">
              EDITION #{ebookId} · READY TO DESIGN &amp; EXPORT
            </div>
            <h2 className="font-display text-xl font-bold text-[#1B1C19]">
              {ebookTitle || `Book #${ebookId}`}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={`/pdf?${new URLSearchParams({
              id: String(ebookId),
              ...(selectedThemeId ? { theme_id: String(selectedThemeId) } : {}),
              ...(selectedTemplateKey ? { template_key: selectedTemplateKey } : {}),
            }).toString()}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex cursor-pointer items-center gap-2 border-2 border-[#1B1C19] bg-[#F5F3EE] px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1C19] transition-colors hover:bg-[#EAE8E3]"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            <span>Open Full PDF</span>
          </a>

          <button
            type="button"
            onClick={() => void handleDownload()}
            disabled={downloadingPdf}
            className="press-btn inline-flex cursor-pointer items-center gap-2 border-2 border-[#1B1C19] bg-[#93000B] px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-all hover:bg-[#B91C1C] disabled:opacity-60"
          >
            {downloadingPdf ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{downloadingPdf ? "Rendering PDF..." : "Download PDF"}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Theme Picker + Layout Switcher */}
        <aside className="space-y-4 border-2 border-[#1B1C19] bg-[#FFFFFF] p-4 shadow-[4px_4px_0px_#1B1C19] xl:col-span-4">
          <div className="flex items-center justify-between border-b-2 border-[#E4E2DD] pb-3">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-[#93000B]" aria-hidden="true" />
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#1B1C19]">
                Pick a Book Theme
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setIncludeCrossBook((v) => !v)}
              className={`cursor-pointer border border-[#1B1C19] px-2 py-1 font-mono text-[10px] font-semibold uppercase transition-colors ${
                includeCrossBook
                  ? "bg-[#1B1C19] text-white"
                  : "bg-[#F5F3EE] text-[#1B1C19] hover:bg-[#EAE8E3]"
              }`}
            >
              {includeCrossBook ? "All Saved Themes" : "This Book's Themes"}
            </button>
          </div>

          {usingFallbackThemes && !includeCrossBook && (
            <div className="border border-[#00497F] bg-[#EFF6FF] px-3 py-2 font-sans text-[11px] text-[#00497F]">
              Showing your saved studio themes for this book.
            </div>
          )}

          {loadingThemes ? (
            <div className="flex items-center gap-2 py-6 font-mono text-xs text-[#474743]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading themes...</span>
            </div>
          ) : themesError ? (
            <div className="border border-[#BA1A1A] bg-[#FFDAD6] p-3 font-sans text-xs text-[#93000A]">
              {themesError}
            </div>
          ) : themes.length === 0 ? (
            <div className="border border-[#E4E2DD] bg-[#FBF9F4] p-3 font-sans text-xs text-[#474743]">
              Using the clean default theme. You can switch page layout styles below!
            </div>
          ) : (
            <div className="max-h-[400px] space-y-2.5 overflow-y-auto pr-1">
              {themes.map((theme) => {
                const isSelected = theme.id === selectedThemeId;
                const tokens = theme.tokens || {};
                const swatches = [
                  tokens.paper || "#FFFFFF",
                  tokens.ink || "#1B1C19",
                  tokens.accent || "#93000B",
                  tokens.wash || "#F5F3EE",
                ];

                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => {
                      setSelectedThemeId(theme.id);
                      if (theme.template_key) {
                        setSelectedTemplateKey(theme.template_key);
                      }
                    }}
                    className={`w-full cursor-pointer border-2 p-3 text-left transition-all duration-150 ${
                      isSelected
                        ? "border-[#93000B] bg-[#FEF3C7]/40 shadow-[3px_3px_0px_#1B1C19]"
                        : "border-[#1B1C19] bg-[#FBF9F4] hover:bg-[#F5F3EE]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-sans text-xs font-bold text-[#1B1C19]">
                            {theme.name}
                          </span>
                          {theme.is_prior && (
                            <span className="inline-flex items-center gap-0.5 border border-[#166534] bg-[#DCFCE7] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#14532D]">
                              <Sparkles className="h-2.5 w-2.5" />
                              Top Pick
                            </span>
                          )}
                          {!theme.is_prior && theme.is_ai_suggested && (
                            <span className="border border-[#00497F] bg-[#EFF6FF] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#00497F]">
                              Suggested
                            </span>
                          )}
                        </div>
                        {theme.rationale && (
                          <p className="mt-1.5 font-sans text-[11px] leading-snug text-[#474743]">
                            {theme.rationale}
                          </p>
                        )}
                      </div>

                      {isSelected && (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center border border-[#1B1C19] bg-[#166534] text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        {swatches.map((hex, i) => (
                          <span
                            key={`${theme.id}-swatch-${i}`}
                            className="h-4 w-4 border border-[#1B1C19]"
                            style={{ backgroundColor: hex }}
                            title={hex}
                          />
                        ))}
                      </div>
                      <span className="font-mono text-[9px] uppercase text-[#474743]">
                        {theme.template_key || "minimalist"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Active Theme Rationale Highlight */}
          {activeTheme?.rationale && (
            <div className="border-2 border-[#1B1C19] bg-[#F5F3EE] p-3">
              <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#93000B]">
                Why This Theme Fits
              </div>
              <p className="mt-1 font-sans text-xs leading-relaxed text-[#1B1C19]">
                {activeTheme.rationale}
              </p>
            </div>
          )}

          {/* Layout Template Switcher */}
          <div className="border-t-2 border-[#E4E2DD] pt-3">
            <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[#474743]">
              Page Layout Style
            </div>
            <div className="flex flex-wrap gap-1.5">
              {TEMPLATE_LAYOUTS.map((tpl) => {
                const active = selectedTemplateKey === tpl.key;
                return (
                  <button
                    key={tpl.key}
                    type="button"
                    onClick={() => setSelectedTemplateKey(tpl.key)}
                    className={`cursor-pointer border border-[#1B1C19] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase transition-colors ${
                      active
                        ? "bg-[#93000B] text-white"
                        : "bg-[#FFFFFF] text-[#1B1C19] hover:bg-[#F5F3EE]"
                    }`}
                  >
                    {tpl.label}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right: Live Book Reader Preview */}
        <section className="flex min-h-0 flex-col border-2 border-[#1B1C19] bg-[#FFFFFF] shadow-[4px_4px_0px_#1B1C19] xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#1B1C19] bg-[#F5F3EE] px-4 py-2.5">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1C19]">
              <Eye className="h-4 w-4 text-[#00497F]" aria-hidden="true" />
              <span>Live Book Preview (Matches PDF Export)</span>
            </div>

            <div className="flex items-center gap-2">
              {loadingPreview && (
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[#93000B]">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Applying theme...
                </span>
              )}

              {/* Zoom Controls */}
              <div className="inline-flex items-center border border-[#1B1C19] bg-[#FFFFFF]">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(55, z - 15))}
                  disabled={zoom <= 55}
                  title="Zoom out to see full page"
                  aria-label="Zoom out"
                  className="cursor-pointer px-2 py-1 text-[#1B1C19] hover:bg-[#F5F3EE] disabled:opacity-40"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="border-x border-[#E4E2DD] px-2 py-0.5 font-mono text-[10px] font-bold text-[#1B1C19] tabular-nums">
                  {zoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(130, z + 15))}
                  disabled={zoom >= 130}
                  title="Zoom in"
                  aria-label="Zoom in"
                  className="cursor-pointer px-2 py-1 text-[#1B1C19] hover:bg-[#F5F3EE] disabled:opacity-40"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                {zoom !== 100 && (
                  <button
                    type="button"
                    onClick={() => setZoom(100)}
                    title="Reset zoom to 100%"
                    aria-label="Reset zoom"
                    className="cursor-pointer border-l border-[#E4E2DD] px-2 py-1 text-[#474743] hover:bg-[#F5F3EE] hover:text-[#1B1C19]"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="relative flex min-h-0 flex-1 flex-col overflow-auto bg-[#EAE8E3] p-3">
            {loadingPreview && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-[#FBF9F4]/90 backdrop-blur-[2px] transition-opacity">
                <Loader2 className="h-7 w-7 animate-spin text-[#93000B]" />
                <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#1B1C19]">
                  Applying Theme &amp; Layout...
                </div>
                <p className="font-sans text-xs text-[#474743]">
                  Rendering your book preview
                </p>
              </div>
            )}

            {previewError ? (
              <div className="border-2 border-[#BA1A1A] bg-[#FFDAD6] p-4 font-sans text-xs text-[#93000A]">
                {previewError}
              </div>
            ) : (
              <div
                className="mx-auto flex w-full flex-1 flex-col items-center"
                style={{
                  minHeight: "760px",
                }}
              >
                <div
                  style={{
                    width: `${10000 / zoom}%`,
                    transform: `scale(${zoom / 100})`,
                    transformOrigin: "top center",
                    height: `${78 * (100 / zoom)}vh`,
                    minHeight: `${760 * (100 / zoom)}px`,
                  }}
                  className="flex flex-col transition-transform duration-150"
                >
                  <iframe
                    key={`${selectedThemeId ?? "default"}-${selectedTemplateKey}`}
                    title={`Preview of ${ebookTitle}`}
                    srcDoc={previewHtml}
                    style={{
                      width: "100%",
                      height: "100%",
                      minHeight: "760px",
                    }}
                    className={`w-full flex-1 overflow-auto border-0 bg-white shadow-[3px_3px_0px_#1B1C19] transition-opacity duration-150 ${
                      loadingPreview ? "opacity-25 pointer-events-none" : "opacity-100"
                    }`}
                  />
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
