"use client";

import React from "react";
import { FileText, Layers, ShieldCheck } from "lucide-react";

const PILLARS = [
  {
    index: "01",
    tag: "GROUNDED INGESTION",
    accent: "text-[#00497F]",
    borderAccent: "border-t-[#00497F]",
    icon: FileText,
    title: "Built From Your Actual Research, Not Thin Air.",
    description:
      "Upload PDFs, lecture slides, markdown drafts, and raw transcripts. Every chapter is anchored to your indexed source pool with explicit citation trails—never generic filler paragraphs.",
    spec: "PDF · DOCX · MARKDOWN · TRANSCRIPTS",
  },
  {
    index: "02",
    tag: "PEDAGOGICAL STRUCTURE",
    accent: "text-[#93000B]",
    borderAccent: "border-t-[#93000B]",
    icon: Layers,
    title: "Multi-Page Editions Designed for Comprehension.",
    description:
      "Instead of a single wall of text, Flivix composes paced chapters, worked examples, callout margins, and interactive comprehension checks tailored to how students actually study.",
    spec: "CHAPTERS · CALLOUTS · WORKED DRILLS",
  },
  {
    index: "03",
    tag: "AUTHORIAL AUTHORITY",
    accent: "text-[#904D00]",
    borderAccent: "border-t-[#904D00]",
    icon: ShieldCheck,
    title: "Your Voice, Calibrated Before a Single Line Prints.",
    description:
      "Define your audience level, tone, and structural constraints upfront. Revise any section, lock approved pages, and export clean web or print-ready editions under your own imprint.",
    spec: "PERSONA LOCK · SECTION REVISION · EXPORT",
  },
];

export function ManifestoSection() {
  return (
    <section
      id="publishing-craft"
      className="border-b-2 border-[#1B1C19] bg-[#F5F3EE] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div
          data-gsap="reveal-up"
          className="mb-14 flex flex-col justify-between gap-6 border-b-2 border-[#1B1C19] pb-8 lg:flex-row lg:items-end"
        >
          <div className="max-w-2xl">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#93000B]">
              PRESS MANIFESTO · NO GENERIC AI SLOP
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-[#1B1C19] sm:text-4xl">
              Most AI Writing Tools Print Noise. Flivix Runs a Proofing Table.
            </h2>
          </div>
          <p className="max-w-md font-sans text-sm leading-relaxed text-[#474743]">
            Educational creators spend years building real expertise. Your
            ebooks should read like deliberate, typeset publications—not
            one-click summaries.
          </p>
        </div>

        {/* 3 Pillar Cards */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article
                key={pillar.index}
                data-gsap="reveal-card"
                className={`flex flex-col justify-between border-2 border-[#1B1C19] border-t-4 ${pillar.borderAccent} bg-[#FFFFFF] p-7 shadow-[4px_4px_0px_#1B1C19]`}
              >
                <div>
                  <div className="flex items-center justify-between border-b-2 border-[#E4E2DD] pb-4">
                    <span
                      className={`font-mono text-xs font-semibold uppercase tracking-[0.12em] ${pillar.accent}`}
                    >
                      {pillar.index} · {pillar.tag}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center border-2 border-[#1B1C19] bg-[#FBF9F4]">
                      <Icon className="h-4 w-4 text-[#1B1C19]" aria-hidden="true" />
                    </div>
                  </div>

                  <h3 className="mt-5 font-display text-2xl font-bold leading-snug text-[#1B1C19]">
                    {pillar.title}
                  </h3>

                  <p className="mt-3 font-sans text-sm leading-relaxed text-[#474743]">
                    {pillar.description}
                  </p>
                </div>

                <div className="mt-6 border-t-2 border-[#E4E2DD] pt-4">
                  <span className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[#1B1C19]">
                    {pillar.spec}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
