"use client";

import React from "react";
import { CheckSquare, FileOutput, Layers, Palette, Radio } from "lucide-react";

const PIPELINE_STAGES = [
  {
    code: "01",
    name: "Idea Architect",
    role: "ANGLE & POSITIONING",
    detail:
      "Refines rough ideas and proposes sharp book angles, titles, and positioning for your target reader.",
    checkpoint: false,
  },
  {
    code: "02",
    name: "Editorial Planner",
    role: "OUTLINE & SCOPE",
    detail:
      "Defines publication scope, target audience, and a structured 10–40 page chapter outline.",
    checkpoint: false,
  },
  {
    code: "03",
    name: "Outline Review",
    role: "HUMAN APPROVAL GATE",
    detail:
      "Pauses so you can approve the chapter plan or ask for changes before any chapters are written.",
    checkpoint: true,
    gateLabel: "CHECKPOINT 01 · APPROVE OR REVISE OUTLINE",
  },
  {
    code: "04",
    name: "Research Agent",
    role: "SOURCE GROUNDING",
    detail:
      "Investigates relevant topics and collects supporting sources grounded in your knowledge base.",
    checkpoint: false,
  },
  {
    code: "05",
    name: "Writing Agent",
    role: "CHAPTER DRAFTING",
    detail:
      "Drafts structured, authoritative chapters matching your tone, vocabulary, and complexity level.",
    checkpoint: true,
    gateLabel: "CHECKPOINT 02 · REVISE CONTENT & FEEDBACK",
  },
  {
    code: "06",
    name: "Art Direction Agent",
    role: "VISUAL IDENTITY",
    detail:
      "Establishes the publication's visual identity, typography pairing, and theme design tokens.",
    checkpoint: false,
  },
  {
    code: "07",
    name: "Design Agent",
    role: "VISUAL LAYOUTS",
    detail:
      "Composes visual layouts with custom editorial illustrations, SVG diagrams, infographics, comparison cards, and timelines.",
    checkpoint: false,
  },
  {
    code: "08",
    name: "Quality & Evals (Upcoming)",
    role: "PLANNED NEXT · GUARDRAILS & EVALS",
    detail:
      "Automated quality evals, citation checks, and safety guardrails are planned next before final export.",
    checkpoint: true,
    gateLabel: "UPCOMING · AUTOMATED EVALS & GUARDRAILS",
  },
];

export function ProofingTableSection() {
  return (
    <section
      id="how-it-works"
      className="border-b-2 border-[#1B1C19] bg-[#131411] bg-press-grid-dark py-20 text-[#E4E2DD] sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div
          data-gsap="reveal-up"
          className="mb-14 flex flex-col justify-between gap-6 border-b border-[#474743] pb-8 lg:flex-row lg:items-end"
        >
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 border border-[#FE932C] bg-[#904D00]/30 px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#FFB77D]">
              <Layers className="h-3.5 w-3.5 text-[#FE932C]" aria-hidden="true" />
              THE PROOFING TABLE · 8 SPECIALIZED EDITORIAL STAGES
            </div>
            <h2 className="mt-4 font-display text-3xl font-bold leading-tight text-[#FBF9F4] sm:text-4xl">
              Eight Specialized Editorial Stages.{" "}
              <span className="text-[#FE932C]">Three Human Approval Gates.</span>
            </h2>
          </div>

          <p className="max-w-md font-sans text-sm leading-relaxed text-[#C8C6C2]">
            Flivix runs a stateful workflow with persistent, real-time
            generation progress—so every stage streams live updates and never
            loses your work across checkpoints.
          </p>
        </div>

        {/* 8-Stage Grid (2 rows of 4 on desktop) */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PIPELINE_STAGES.map((stage) => (
            <article
              key={stage.code}
              data-gsap="reveal-card"
              className={`flex flex-col justify-between border-2 p-5 ${
                stage.checkpoint
                  ? "border-[#FE932C] bg-[#1B1C19] shadow-[4px_4px_0px_#FE932C]"
                  : "border-[#474743] bg-[#1B1C19] shadow-[4px_4px_0px_#00497F]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-2xl font-semibold text-[#FBF9F4]">
                    {stage.code}
                  </span>
                  <span
                    className={`rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                      stage.checkpoint
                        ? "border border-[#FE932C] bg-[#904D00]/40 text-[#FFB77D]"
                        : "border border-[#474743] bg-[#131411] text-[#A0CAFF]"
                    }`}
                  >
                    {stage.role}
                  </span>
                </div>

                <h3 className="mt-4 font-display text-xl font-bold text-[#FBF9F4]">
                  {stage.name}
                </h3>

                <p className="mt-2.5 font-sans text-xs leading-relaxed text-[#C8C6C2]">
                  {stage.detail}
                </p>
              </div>

              {stage.checkpoint ? (
                <div className="mt-5 flex items-center gap-2 border-t border-[#FE932C]/40 pt-3 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#FE932C]">
                  <CheckSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{stage.gateLabel}</span>
                </div>
              ) : (
                <div className="mt-5 border-t border-[#474743] pt-3 font-mono text-[10px] uppercase tracking-[0.08em] text-[#ACABA7]">
                  AUTOMATED PRESS STAGE
                </div>
              )}
            </article>
          ))}
        </div>

        {/* Full-Width Design Studio, Real-Time Progress & Print-Ready PDF Banner */}
        <article
          data-gsap="reveal-card"
          className="mt-8 border-2 border-[#FBF9F4] bg-[#93000B] p-6 text-white shadow-[6px_6px_0px_#FBF9F4] sm:p-8"
        >
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 border border-white/40 bg-[#1B1C19]/30 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
                <FileOutput className="h-3.5 w-3.5" aria-hidden="true" />
                DESIGN STUDIO &amp; PRINT-READY PDF EXPORT
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold leading-snug text-white sm:text-3xl">
                Customize Themes in the Design Studio Before Rendering Your
                10–40 Page PDF.
              </h3>
              <p className="mt-3 font-sans text-sm leading-relaxed text-white/90">
                Before exporting the final HTML, CSS, and SVG layout to a
                print-ready PDF, preview your publication in the Design Studio.
                Switch curated design themes, tune typography and color tokens,
                and request AI-assisted section revisions while tracking
                persistent, real-time generation progress.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-5">
              <div className="border-2 border-[#1B1C19] bg-[#FBF9F4] p-4 text-[#1B1C19] shadow-[4px_4px_0px_#1B1C19]">
                <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#904D00]">
                  <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                  DESIGN STUDIO
                </div>
                <div className="mt-1.5 font-display text-lg font-bold">
                  Curated Themes &amp; Tokens
                </div>
                <p className="mt-1 font-sans text-xs text-[#474743]">
                  Customize typography, color tokens, and section layouts before
                  final PDF export.
                </p>
              </div>

              <div className="border-2 border-[#1B1C19] bg-[#FBF9F4] p-4 text-[#1B1C19] shadow-[4px_4px_0px_#1B1C19]">
                <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#00497F]">
                  <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                  LIVE PROGRESS
                </div>
                <div className="mt-1.5 font-display text-lg font-bold">
                  Stateful Checkpoints
                </div>
                <p className="mt-1 font-sans text-xs text-[#474743]">
                  Real-time stage updates with persistent state so generation
                  never loses progress.
                </p>
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
