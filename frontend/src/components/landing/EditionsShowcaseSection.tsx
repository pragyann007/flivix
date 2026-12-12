"use client";

import React, { useState } from "react";
import { BookMarked, Check, Code2, Compass } from "lucide-react";

type SpecimenId = "monograph" | "manual" | "cohort";

interface Specimen {
  id: SpecimenId;
  code: string;
  label: string;
  title: string;
  subtitle: string;
  chapterTag: string;
  chapterTitle: string;
  excerpt: string;
  calloutLabel: string;
  calloutText: string;
  pages: string;
  accentBg: string;
  accentText: string;
  borderAccent: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SPECIMENS: Specimen[] = [
  {
    id: "monograph",
    code: "SPECIMEN 01",
    label: "Archival Monograph",
    title: "Hybrid Retrieval & Ranking Systems",
    subtitle: "For graduate seminars & deep technical courses",
    chapterTag: "CHAPTER 04 · PAGE 18 OF 64",
    chapterTitle: "Why Dense Vectors Alone Fail Exact-Match Queries",
    excerpt:
      "When learners search for error codes, theorem names, or API flags, cosine similarity over 768-dimensional embeddings smooths away lexical precision. Pairing BM25 inverted indices with Reciprocal Rank Fusion preserves both semantic intent and exact token recall.",
    calloutLabel: "MARGIN PROOF · SOURCE [02]",
    calloutText:
      "Reciprocal Rank Fusion scores each candidate d as sum(1 / (k + rank_i(d))) with k = 60, stabilizing rankings across uncalibrated score distributions.",
    pages: "64 PAGES · 8 CHAPTERS · 14 WORKED DERIVATIONS",
    accentBg: "bg-[#93000B]",
    accentText: "text-[#93000B]",
    borderAccent: "border-[#93000B]",
    icon: BookMarked,
  },
  {
    id: "manual",
    code: "SPECIMEN 02",
    label: "Technical Field Manual",
    title: "Production Evaluation Harnesses",
    subtitle: "For engineering teams & bootcamp curricula",
    chapterTag: "MODULE 02 · PAGE 09 OF 42",
    chapterTitle: "Separating Retrieval Recall From Generation Faithfulness",
    excerpt:
      "Before tuning prompt templates, isolate whether failures originate in chunking boundaries or model synthesis. A split evaluation harness logs context precision independently from answer groundedness.",
    calloutLabel: "BLUEPRINT SPEC · HARNESS RULE",
    calloutText:
      "Chunking at 512 fixed tokens severs code blocks from their explanations. Split on AST and heading boundaries first, then enforce a 15% semantic overlap.",
    pages: "42 PAGES · 6 MODULES · 9 BENCHMARK TABLES",
    accentBg: "bg-[#00497F]",
    accentText: "text-[#00497F]",
    borderAccent: "border-[#00497F]",
    icon: Code2,
  },
  {
    id: "cohort",
    code: "SPECIMEN 03",
    label: "Cohort Study Guide",
    title: "Applied Systems Design Workbook",
    subtitle: "For live cohorts, workshops & self-paced tracks",
    chapterTag: "WEEK 03 · PAGE 24 OF 56",
    chapterTitle: "Designing Backpressure Under Burst Traffic",
    excerpt:
      "Unbounded queues turn transient latency spikes into cascading memory exhaustion. Bounded ring buffers paired with explicit shed policies keep p99 response times predictable during traffic surges.",
    calloutLabel: "COMPREHENSION CHECK · DRILL 3.2",
    calloutText:
      "Given a worker pool of 16 threads and 40ms median task duration, calculate the maximum queue depth before p99 latency crosses your 250ms SLA.",
    pages: "56 PAGES · 5 WEEKS · 20 COHORT DRILLS",
    accentBg: "bg-[#904D00]",
    accentText: "text-[#904D00]",
    borderAccent: "border-[#904D00]",
    icon: Compass,
  },
];

export function EditionsShowcaseSection() {
  const [activeId, setActiveId] = useState<SpecimenId>("monograph");
  const active = SPECIMENS.find((s) => s.id === activeId) ?? SPECIMENS[0];
  const ActiveIcon = active.icon;

  return (
    <section
      id="editions"
      className="border-b-2 border-[#1B1C19] bg-[#F0EEE9] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div
          data-gsap="reveal-up"
          className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end"
        >
          <div className="max-w-2xl">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#00497F]">
              EDITION SPECIMENS · THEMEABLE MULTI-PAGE LAYOUTS
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-[#1B1C19] sm:text-4xl">
              Three Editorial Press Themes. One Structured Manuscript.
            </h2>
          </div>
          <p className="max-w-md font-sans text-sm leading-relaxed text-[#474743]">
            Select a specimen below to inspect how Flivix typesets chapters,
            source citations, and comprehension drills for different learning
            formats.
          </p>
        </div>

        {/* Specimen Selector Tabs */}
        <div
          data-gsap="reveal-up"
          className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-3"
          role="tablist"
          aria-label="Edition theme specimens"
        >
          {SPECIMENS.map((item) => {
            const isSelected = item.id === active.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveId(item.id)}
                className={`flex items-center justify-between border-2 border-[#1B1C19] px-5 py-4 text-left transition-all duration-100 cursor-pointer ${
                  isSelected
                    ? "bg-[#1B1C19] text-[#FBF9F4] shadow-[4px_4px_0px_#93000B]"
                    : "bg-[#FFFFFF] text-[#1B1C19] hover:bg-[#F5F3EE]"
                }`}
              >
                <div>
                  <div
                    className={`font-mono text-[10px] font-medium uppercase tracking-[0.12em] ${
                      isSelected ? "text-[#FE932C]" : "text-[#474743]"
                    }`}
                  >
                    {item.code}
                  </div>
                  <div className="mt-0.5 font-display text-lg font-bold">
                    {item.label}
                  </div>
                </div>
                <Icon
                  className={`h-5 w-5 ${
                    isSelected ? "text-[#FBF9F4]" : "text-[#1B1C19]"
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Editorial Spread Preview Card (Purely Landing Showcase) */}
        <div
          data-gsap="reveal-card"
          className="border-2 border-[#1B1C19] bg-[#FFFFFF] shadow-[6px_6px_0px_#1B1C19]"
        >
          {/* Specimen Top Running Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#1B1C19] bg-[#F5F3EE] px-6 py-3.5">
            <div className="flex items-center gap-3">
              <span
                className={`inline-flex h-7 w-7 items-center justify-center border-2 border-[#1B1C19] text-white ${active.accentBg}`}
              >
                <ActiveIcon className="h-3.5 w-3.5" />
              </span>
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#1B1C19]">
                {active.label} — {active.title}
              </span>
            </div>
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[#474743]">
              {active.pages}
            </span>
          </div>

          {/* Two-Page Book Spread Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Page: Table of Contents & Metadata */}
            <div className="border-b-2 border-[#1B1C19] bg-[#FBF9F4] p-7 sm:p-9 lg:col-span-5 lg:border-b-0 lg:border-r-2">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#474743]">
                EDITION FOLIO · {active.code}
              </div>
              <h3 className="mt-2 font-display text-2xl font-bold text-[#1B1C19] sm:text-3xl">
                {active.title}
              </h3>
              <p className="mt-2 font-sans text-sm text-[#474743]">
                {active.subtitle}
              </p>

              <div className="mt-7 border-t-2 border-[#1B1C19] pt-5">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1B1C19]">
                  INCLUDED EDITION STRUCTURE
                </div>
                <ul className="mt-4 space-y-3">
                  {[
                    "Indexed Chapter & Section Hierarchy",
                    "Inline Source Citations & Margin Notes",
                    "Interactive Comprehension Checkpoints",
                    "Exportable Web Reader & Print PDF",
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2.5 font-sans text-xs font-medium text-[#1B1C19]"
                    >
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center border border-[#1B1C19] bg-[#DCFCE7]">
                        <Check className="h-3 w-3 text-[#166534]" aria-hidden="true" />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Right Page: Sample Typeset Chapter Spread */}
            <div className="bg-[#FFFFFF] p-7 sm:p-10 lg:col-span-7">
              <div className="flex items-center justify-between border-b border-[#C8C6C2] pb-3">
                <span
                  className={`font-mono text-[11px] font-semibold uppercase tracking-[0.14em] ${active.accentText}`}
                >
                  {active.chapterTag}
                </span>
                <span className="font-mono text-[11px] text-[#474743]">
                  TYPESET PROOF
                </span>
              </div>

              <h4 className="mt-6 font-display text-2xl font-bold leading-snug text-[#1B1C19] sm:text-[28px]">
                {active.chapterTitle}
              </h4>

              <p className="mt-4 font-sans text-[15px] leading-[1.75] text-[#1B1C19]/90">
                {active.excerpt}
              </p>

              {/* Editorial Margin / Callout Box */}
              <div
                className={`mt-7 border-2 border-[#1B1C19] border-l-4 ${active.borderAccent} bg-[#F5F3EE] p-5`}
              >
                <div
                  className={`font-mono text-[10px] font-semibold uppercase tracking-[0.14em] ${active.accentText}`}
                >
                  {active.calloutLabel}
                </div>
                <p className="mt-2 font-sans text-sm leading-relaxed text-[#1B1C19]">
                  {active.calloutText}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
