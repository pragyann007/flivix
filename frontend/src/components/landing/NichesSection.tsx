"use client";

import React, { useState } from "react";
import {
  Activity,
  Atom,
  BookOpen,
  ChefHat,
  HeartHandshake,
  Stethoscope,
} from "lucide-react";

const NICHES = [
  {
    id: "health",
    label: "Health & Wellness",
    icon: Activity,
    editionExample: "The Metabolic Recovery Field Guide (28 Pages)",
    sources:
      "Clinical PDFs, DOCX client protocols, TXT research notes & pasted video scripts",
    outcome:
      "Replace scattered Instagram carousels with a structured patient-ready handbook grounded in your clinical framework.",
  },
  {
    id: "science",
    label: "Science & Education",
    icon: Atom,
    editionExample: "Applied Hybrid Retrieval & Vector Systems (36 Pages)",
    sources: "Lecture PDFs, DOCX lab manuals, TXT notes & pasted scripts",
    outcome:
      "Turn semester-long slide decks into indexed study manuals with SVG architecture diagrams and worked derivations.",
  },
  {
    id: "relationships",
    label: "Relationships & Parenting",
    icon: HeartHandshake,
    editionExample: "Repairing Communication Under Stress (22 Pages)",
    sources: "Workshop scripts, counseling DOCX guides, TXT essays & rough notes",
    outcome:
      "Deliver warm, reflective workbooks with guided exercises and comparison cards parents can revisit offline.",
  },
  {
    id: "food",
    label: "Food & Cooking",
    icon: ChefHat,
    editionExample: "Fermentation & Kitchen Chemistry Primer (32 Pages)",
    sources: "Pasted recipe scripts, DOCX prep sheets, TXT kitchen logs",
    outcome:
      "Compile tested ratios, temperature timelines, and visual technique breakdowns into a collectible kitchen manual.",
  },
  {
    id: "dental",
    label: "Dental & Healthcare Education",
    icon: Stethoscope,
    editionExample: "Post-Op Implant Care & Patient Atlas (18 Pages)",
    sources: "Clinical SOP PDFs, DOCX patient FAQs, TXT chairside scripts",
    outcome:
      "Publish clear, reassuring visual guides with step-by-step recovery timelines that patients actually read.",
  },
  {
    id: "personal",
    label: "Personal Development",
    icon: BookOpen,
    editionExample: "Deep Work Systems for Solo Builders (24 Pages)",
    sources: "TXT newsletter drafts, rough idea notes, PDF book outlines",
    outcome:
      "Synthesize years of newsletter essays into one cohesive manifesto and actionable workbook under your imprint.",
  },
];

const PRINCIPLES = [
  {
    num: "01",
    title: "Creator identity matters",
    body: "Your Digital Persona locks voice, cadence, and audience depth—never generic templates.",
  },
  {
    num: "02",
    title: "Knowledge should be reusable",
    body: "Ingest sources once into your personal pool and draw from them across multiple editions.",
  },
  {
    num: "03",
    title: "Visual communication matters",
    body: "Custom illustrations, SVG diagrams, and comparison cards clarify what prose alone cannot.",
  },
  {
    num: "04",
    title: "AI assists, humans approve",
    body: "Mandatory checkpoints let you sign off on ideas, outlines, revisions, and final proofs.",
  },
  {
    num: "05",
    title: "Quality over volume",
    body: "One authoritative 10–40 page publication outlasts a hundred disposable social posts.",
  },
];

export function NichesSection() {
  const [activeId, setActiveId] = useState(NICHES[0].id);
  const active = NICHES.find((n) => n.id === activeId) ?? NICHES[0];
  const ActiveIcon = active.icon;

  return (
    <section
      id="niches"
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
              BUILT FOR EDUCATORS WHO TEACH · 6 CREATOR NICHES
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-[#1B1C19] sm:text-4xl">
              Crafted for Subject-Matter Experts Across Every Teaching Discipline.
            </h2>
          </div>
          <p className="max-w-md font-sans text-sm leading-relaxed text-[#474743]">
            Select a creator category to see how Flivix turns raw source
            material into structured, visual publications.
          </p>
        </div>

        {/* Interactive Niche Tabs + Showcase Card */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Niche Selector List */}
          <div
            data-gsap="reveal-up"
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1"
            role="tablist"
            aria-label="Creator Niches"
          >
            {NICHES.map((niche) => {
              const Icon = niche.icon;
              const isSelected = niche.id === active.id;
              return (
                <button
                  key={niche.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveId(niche.id)}
                  className={`flex cursor-pointer items-center justify-between border-2 border-[#1B1C19] px-4 py-3.5 text-left transition-all duration-100 ${
                    isSelected
                      ? "bg-[#1B1C19] text-[#FBF9F4] shadow-[4px_4px_0px_#93000B]"
                      : "bg-[#FFFFFF] text-[#1B1C19] hover:bg-[#F5F3EE]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`h-4 w-4 ${
                        isSelected ? "text-[#FE932C]" : "text-[#93000B]"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="font-sans text-sm font-semibold">
                      {niche.label}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[10px] uppercase tracking-wider ${
                      isSelected ? "text-[#FE932C]" : "text-[#474743]"
                    }`}
                  >
                    {isSelected ? "ACTIVE" : "INSPECT"}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Niche Specimen Card */}
          <div
            data-gsap="reveal-card"
            className="flex flex-col justify-between border-2 border-[#1B1C19] bg-[#FFFFFF] p-7 shadow-[6px_6px_0px_#1B1C19] sm:p-9 lg:col-span-7"
          >
            <div>
              <div className="flex items-center justify-between border-b-2 border-[#E4E2DD] pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center border-2 border-[#1B1C19] bg-[#93000B] text-white">
                    <ActiveIcon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#1B1C19]">
                    {active.label}
                  </span>
                </div>
                <span className="rounded-[2px] border border-[#1B1C19] bg-[#FEF3C7] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#78350F]">
                  SPECIMEN BRIEF
                </span>
              </div>

              <div className="mt-6 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#00497F]">
                SAMPLE PUBLICATION TITLE
              </div>
              <h3 className="mt-1.5 font-display text-2xl font-bold leading-snug text-[#1B1C19] sm:text-3xl">
                {active.editionExample}
              </h3>

              <p className="mt-4 font-sans text-[15px] leading-relaxed text-[#474743]">
                {active.outcome}
              </p>

              <div className="mt-6 border-2 border-[#1B1C19] border-l-4 border-l-[#00497F] bg-[#FBF9F4] p-4">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#00497F]">
                  INGESTED SOURCE INPUTS
                </div>
                <div className="mt-1 font-sans text-sm font-medium text-[#1B1C19]">
                  {active.sources}
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#E4E2DD] pt-4 font-mono text-[11px] uppercase tracking-[0.1em] text-[#474743]">
              <span>DIGITAL PERSONA LOCKED</span>
              <span className="text-[#93000B]">PRINT-READY PDF · 10–40 PAGES</span>
            </div>
          </div>
        </div>

        {/* 5 Core Principles Strip */}
        <div className="mt-16">
          <div
            data-gsap="reveal-up"
            className="mb-6 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1B1C19]"
          >
            FIVE CORE PRESS PRINCIPLES
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {PRINCIPLES.map((p) => (
              <div
                key={p.num}
                data-gsap="reveal-card"
                className="border-2 border-[#1B1C19] bg-[#FBF9F4] p-5 shadow-[3px_3px_0px_#1B1C19]"
              >
                <span className="font-mono text-xs font-semibold text-[#93000B]">
                  {p.num}
                </span>
                <h4 className="mt-2 font-display text-lg font-bold leading-snug text-[#1B1C19]">
                  {p.title}
                </h4>
                <p className="mt-2 font-sans text-xs leading-relaxed text-[#474743]">
                  {p.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
