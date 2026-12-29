"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, Edit3, Eye } from "lucide-react";

const CHECKPOINTS = [
  {
    code: "GATE 01",
    title: "Outline & Scope Sign-Off",
    body: "Approve chapter sequencing, word budgets, and source coverage before prose generation begins.",
    icon: CheckCircle2,
  },
  {
    code: "GATE 02",
    title: "Citation & Guardrail Checks (Upcoming)",
    body: "Automated fact-checking evals and safety guardrails are planned next so you can spot unsupported claims before export.",
    icon: Eye,
  },
  {
    code: "GATE 03",
    title: "Theme Selection & PDF Preview",
    body: "After chapters finish, preview your book across multiple print-ready themes and download the matching PDF.",
    icon: Edit3,
  },
];

export function CheckpointSection() {
  return (
    <section className="border-b-2 border-[#1B1C19] bg-[#131411] bg-press-grid-dark py-20 text-[#E4E2DD] sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Left Narrative */}
          <div data-gsap="reveal-up" className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 border border-[#FE932C] bg-[#904D00]/30 px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#FFB77D]">
              <AlertTriangle className="h-3.5 w-3.5 text-[#FE932C]" aria-hidden="true" />
              HUMAN-IN-THE-LOOP BY DESIGN
            </div>

            <h2 className="mt-5 font-display text-3xl font-bold leading-tight text-[#FBF9F4] sm:text-4xl">
              Automated Speed.{" "}
              <span className="text-[#FE932C]">Uncompromised Editorial Control.</span>
            </h2>

            <p className="mt-5 font-sans text-base leading-relaxed text-[#C8C6C2]">
              Black-box generators hand you a finished file and hope you don&apos;t
              notice the errors. Flivix treats AI as an assistant compositor on
              your proofing desk—pausing at ochre checkpoints so you direct the
              argument, verify technical accuracy, and own every page.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-4 border-t border-[#474743] pt-6 sm:grid-cols-3">
              <div>
                <div className="font-mono text-2xl font-semibold text-[#FBF9F4]">
                  100%
                </div>
                <div className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[#ACABA7]">
                  Source-Traceable
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-semibold text-[#FE932C]">
                  3 Gates
                </div>
                <div className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[#ACABA7]">
                  Author Sign-Off
                </div>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <div className="font-mono text-2xl font-semibold text-[#FBF9F4]">
                  0%
                </div>
                <div className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[#ACABA7]">
                  Unreviewed Print
                </div>
              </div>
            </div>
          </div>

          {/* Right Checkpoint Cards */}
          <div className="flex flex-col gap-4 lg:col-span-6">
            {CHECKPOINTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.code}
                  data-gsap="reveal-card"
                  className="border-2 border-[#ACABA7] bg-[#1B1C19] p-6 shadow-[4px_4px_0px_#FE932C]"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FE932C]">
                        {item.code}
                      </span>
                      <h3 className="mt-1 font-display text-xl font-bold text-[#FBF9F4]">
                        {item.title}
                      </h3>
                    </div>
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#FE932C] bg-[#904D00]/25">
                      <Icon className="h-4 w-4 text-[#FE932C]" aria-hidden="true" />
                    </div>
                  </div>
                  <p className="mt-3 font-sans text-sm leading-relaxed text-[#C8C6C2]">
                    {item.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
