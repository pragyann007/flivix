"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

const CREATORS = [
  {
    role: "TECHNICAL INSTRUCTORS",
    title: "Turn Slide Decks Into Lasting Reference Books",
    detail:
      "Convert 80-slide lecture decks and live coding transcripts into coherent, indexed study manuals your students keep after the cohort ends.",
  },
  {
    role: "RESEARCH AUTHORS",
    title: "Distill Dense Papers Into Accessible Monographs",
    detail:
      "Synthesize multiple PDFs and lab notes into structured multi-chapter primers with every equation and citation preserved.",
  },
  {
    role: "COHORT EDUCATORS",
    title: "Ship Interactive Workbooks Every Semester",
    detail:
      "Embed comprehension checks, reflection prompts, and worked drills directly between chapters without wrestling with layout software.",
  },
  {
    role: "INDEPENDENT STUDIOS",
    title: "Publish Under Your Own Editorial Imprint",
    detail:
      "Apply consistent typography, paper palettes, and structural rules across every guide you release to your audience.",
  },
];

const FAQS = [
  {
    q: "How is Flivix different from a general AI writing assistant?",
    a: "General chat tools generate ungrounded prose one prompt at a time. Flivix indexes your actual source files first, locks your author persona, and enforces human-in-the-loop checkpoints for outlines, citations, and multi-page layout before anything is exported.",
  },
  {
    q: "Can I review and edit chapters before the final ebook is built?",
    a: "Yes. Every edition passes through explicit approval gates. You sign off on the chapter outline first, inspect draft pages, request targeted section revisions, and lock approved spreads before publishing.",
  },
  {
    q: "What source formats can I feed into Flivix?",
    a: "Flivix ingests PDFs, DOCX documents, Markdown files, lecture scripts, and raw notes. Sources are chunked and indexed so every generated section remains traceable to your material.",
  },
  {
    q: "What formats can I publish my finished educational ebook in?",
    a: "You can publish themeable multi-page web editions with interactive comprehension elements as well as clean, print-ready PDFs formatted for reading on tablets or paper.",
  },
];

export function CreatorsAndFaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="border-b-2 border-[#1B1C19] bg-[#FBF9F4] py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Who Publishes With Flivix */}
        <div data-gsap="reveal-up" className="mb-12 max-w-2xl">
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#93000B]">
            BUILT FOR EDUCATORS · WHO PUBLISHES HERE
          </span>
          <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-[#1B1C19] sm:text-4xl">
            Designed for Creators Who Teach With Precision.
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CREATORS.map((item) => (
            <div
              key={item.role}
              data-gsap="reveal-card"
              className="border-2 border-[#1B1C19] bg-[#F5F3EE] p-6 shadow-[4px_4px_0px_#1B1C19]"
            >
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#904D00]">
                {item.role}
              </span>
              <h3 className="mt-2 font-display text-xl font-bold leading-snug text-[#1B1C19]">
                {item.title}
              </h3>
              <p className="mt-3 font-sans text-xs leading-relaxed text-[#474743]">
                {item.detail}
              </p>
            </div>
          ))}
        </div>

        {/* FAQ */}
        <div id="faq" className="mt-24 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div data-gsap="reveal-up" className="lg:col-span-4">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#00497F]">
              PRESS FAQ · TECHNICAL & EDITORIAL
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-[#1B1C19]">
              Common Questions From Authors.
            </h2>
            <p className="mt-3 font-sans text-sm leading-relaxed text-[#474743]">
              Everything you need to know about source grounding, human
              checkpoints, and edition exports.
            </p>
          </div>

          <div data-gsap="reveal-up" className="space-y-4 lg:col-span-8">
            {FAQS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={item.q}
                  className="border-2 border-[#1B1C19] bg-[#FFFFFF] shadow-[3px_3px_0px_#1B1C19]"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left"
                  >
                    <span className="font-sans text-[15px] font-semibold text-[#1B1C19]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#1B1C19] transition-transform duration-150 ${
                        isOpen ? "rotate-180 text-[#93000B]" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t-2 border-[#E4E2DD] bg-[#FBF9F4] px-6 py-4">
                      <p className="font-sans text-sm leading-relaxed text-[#474743]">
                        {item.a}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
