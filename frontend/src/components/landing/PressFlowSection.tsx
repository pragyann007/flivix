"use client";

import React from "react";
import { CheckSquare } from "lucide-react";

const STAGES = [
  {
    step: "01",
    title: "Ingest Source Material",
    verb: "COLLECT & INDEX",
    detail:
      "Gather slide decks, research papers, cohort notes, and raw scripts into a single structured knowledge pool.",
    checkpoint: false,
  },
  {
    step: "02",
    title: "Calibrate Author Persona",
    verb: "VOICE & AUDIENCE",
    detail:
      "Set reading level, technical depth, pedagogical cadence, and visual theme rules before drafting starts.",
    checkpoint: false,
  },
  {
    step: "03",
    title: "Approve Edition Outline",
    verb: "HUMAN CHECKPOINT",
    detail:
      "Inspect every chapter title, learning objective, and source mapping. Reorder or rewrite before full composition.",
    checkpoint: true,
  },
  {
    step: "04",
    title: "Compose & Revise Pages",
    verb: "MULTI-PAGE DRAFTING",
    detail:
      "Generate multi-page spreads with diagrams, callouts, and interactive drills. Request targeted revisions per section.",
    checkpoint: true,
  },
  {
    step: "05",
    title: "Publish Themeable Edition",
    verb: "WEB & PRINT EXPORT",
    detail:
      "Lock the final proof and distribute as a responsive interactive reader or crisp print-ready PDF.",
    checkpoint: false,
  },
];

export function PressFlowSection() {
  return (
    <section
      id="how-it-works"
      className="border-b-2 border-[#1B1C19] bg-[#FBF9F4] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div
          data-gsap="reveal-up"
          className="mx-auto mb-14 max-w-3xl text-center"
        >
          <span className="inline-block border-2 border-[#1B1C19] bg-[#F0EEE9] px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#1B1C19]">
            01–05 EDITORIAL PRESS FLOW
          </span>
          <h2 className="mt-4 font-display text-3xl font-bold leading-tight text-[#1B1C19] sm:text-4xl">
            From Messy Source Folder to Bound Educational Edition
          </h2>
          <p className="mt-4 font-sans text-base leading-relaxed text-[#474743]">
            Every Flivix publication moves through five deliberate press stages,
            with mandatory ochre checkpoints where you steer structure and tone.
          </p>
        </div>

        {/* 5-Stage Editorial Flow */}
        <div className="relative grid grid-cols-1 gap-5 md:grid-cols-5">
          {STAGES.map((stage) => (
            <div
              key={stage.step}
              data-gsap="reveal-card"
              className={`flex flex-col justify-between border-2 border-[#1B1C19] p-5 ${
                stage.checkpoint
                  ? "bg-[#FEF3C7] shadow-[4px_4px_0px_#904D00]"
                  : "bg-[#FFFFFF] shadow-[4px_4px_0px_#1B1C19]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-2xl font-semibold text-[#1B1C19]">
                    {stage.step}
                  </span>
                  {stage.checkpoint ? (
                    <span className="inline-flex items-center gap-1 rounded-[2px] border border-[#904D00] bg-[#FE932C]/25 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#78350F]">
                      <CheckSquare className="h-3 w-3" aria-hidden="true" />
                      GATE
                    </span>
                  ) : (
                    <span className="rounded-[2px] border border-[#1B1C19] bg-[#F0EEE9] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#474743]">
                      PRESS
                    </span>
                  )}
                </div>

                <div className="mt-4 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#93000B]">
                  {stage.verb}
                </div>
                <h3 className="mt-1 font-display text-xl font-bold leading-snug text-[#1B1C19]">
                  {stage.title}
                </h3>
                <p className="mt-3 font-sans text-xs leading-relaxed text-[#474743]">
                  {stage.detail}
                </p>
              </div>

              <div className="mt-5 border-t border-[#1B1C19]/20 pt-3 font-mono text-[10px] uppercase tracking-[0.1em] text-[#1B1C19]">
                {stage.checkpoint
                  ? "Requires Author Sign-Off"
                  : "Structured Studio Step"}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
