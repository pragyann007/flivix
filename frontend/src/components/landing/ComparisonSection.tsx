"use client";

import React from "react";
import { BookMarked, Clock, Layers, Sparkles } from "lucide-react";

const EPHEMERAL_ITEMS = [
  "Buried in algorithmic feeds within 48 hours",
  "Fragmented across threads, scripts, and voice notes",
  "Impossible for students to reference or study offline",
  "Generic AI summaries flatten your actual voice",
];

const LASTING_BOOK_ITEMS = [
  "10–40 page structured digital publication built to keep",
  "Grounded in your reusable Knowledge Ingestion pool",
  "Calibrated to your Digital Persona, tone, and audience",
  "Typeset with custom SVG diagrams, cards, and timelines",
];

export function ComparisonSection() {
  return (
    <section
      id="why-flivix"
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
              THE EPHEMERAL POST VS. THE LASTING BOOK
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-[#1B1C19] sm:text-4xl">
              Feeds Forget Your Best Work in Two Days. Books Compound Authority.
            </h2>
          </div>
          <p className="max-w-md font-sans text-sm leading-relaxed text-[#474743]">
            Your best ideas already live in YouTube scripts, blog drafts, and
            lecture notes. Upload them as PDF, DOCX, TXT, or pasted text into a
            reusable personal knowledge base—and turn them into a durable book.
          </p>
        </div>

        {/* Two-Column Editorial Comparison */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Left: Ephemeral Social Post */}
          <div
            data-gsap="reveal-card"
            className="flex flex-col justify-between border-2 border-[#1B1C19] bg-[#EAE8E3] p-7 sm:p-8"
          >
            <div>
              <div className="flex items-center justify-between border-b-2 border-[#C8C6C2] pb-4">
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#474743]">
                  01 · EPHEMERAL FEED CONTENT
                </span>
                <div className="flex h-9 w-9 items-center justify-center border-2 border-[#1B1C19] bg-[#F5F3EE]">
                  <Clock className="h-4 w-4 text-[#474743]" aria-hidden="true" />
                </div>
              </div>

              <h3 className="mt-5 font-display text-2xl font-bold text-[#1B1C19]">
                Scattered Threads, Clips &amp; Forgotten Notes
              </h3>

              <ul className="mt-6 space-y-3.5">
                {EPHEMERAL_ITEMS.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 font-sans text-sm leading-relaxed text-[#474743]"
                  >
                    <span className="mt-1.5 h-2 w-2 shrink-0 bg-[#474743]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 border-t-2 border-[#C8C6C2] pt-4 font-mono text-[11px] uppercase tracking-[0.1em] text-[#474743]">
              LIFESPAN: ~48 HOURS · NO REUSABLE STRUCTURE
            </div>
          </div>

          {/* Right: Lasting Flivix Publication */}
          <div
            data-gsap="reveal-card"
            className="flex flex-col justify-between border-2 border-[#1B1C19] border-t-4 border-t-[#93000B] bg-[#FFFFFF] p-7 shadow-[6px_6px_0px_#1B1C19] sm:p-8"
          >
            <div>
              <div className="flex items-center justify-between border-b-2 border-[#E4E2DD] pb-4">
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#93000B]">
                  02 · FLIVIX DIGITAL PUBLICATION
                </span>
                <div className="flex h-9 w-9 items-center justify-center border-2 border-[#1B1C19] bg-[#93000B] text-white">
                  <BookMarked className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>

              <h3 className="mt-5 font-display text-2xl font-bold text-[#1B1C19]">
                Structured 10–40 Page Edition Built to Keep
              </h3>

              <ul className="mt-6 space-y-3.5">
                {LASTING_BOOK_ITEMS.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 font-sans text-sm font-medium leading-relaxed text-[#1B1C19]"
                  >
                    <span className="mt-1.5 h-2 w-2 shrink-0 bg-[#93000B]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {/* Two Pillars Callout */}
              <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="border-2 border-[#1B1C19] bg-[#FBF9F4] p-3.5">
                  <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#00497F]">
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    KNOWLEDGE INGESTION
                  </div>
                  <p className="mt-1 font-sans text-xs text-[#474743]">
                    Reusable personal knowledge base from uploaded PDFs, DOCX,
                    TXT, and pasted scripts or rough ideas.
                  </p>
                </div>
                <div className="border-2 border-[#1B1C19] bg-[#FBF9F4] p-3.5">
                  <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#904D00]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    DIGITAL PERSONA
                  </div>
                  <p className="mt-1 font-sans text-xs text-[#474743]">
                    Captures your voice, expertise, audience level, and layout
                    preferences.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 border-t-2 border-[#E4E2DD] pt-4 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#166534]">
              LIFESPAN: PERMANENT ARTIFACT · PRINT-READY PDF
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
