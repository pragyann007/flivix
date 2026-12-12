"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "How is Flivix different from a general AI writing assistant?",
    a: "General chat tools rely on one-shot, ungrounded prompts. Flivix pairs a persistent Digital Persona with a reusable knowledge base built from your uploaded PDF, DOCX, TXT, and rough text sources—then routes your book through 8 specialized editorial stages with human-in-the-loop approval checkpoints.",
  },
  {
    q: "How does pricing work—is the first book really free?",
    a: "Yes. You can generate your first complete 10–40 page publication free with full access to Knowledge Ingestion, Digital Persona, human approval checkpoints, Design Studio themes, and Print-Ready PDF export. After that, $19 USD gets you 2 full publications, or $49 USD for 6.",
  },
  {
    q: "Can I approve and revise outlines, content, and themes before exporting?",
    a: "Yes. Flivix runs a stateful workflow with persistent, real-time generation progress that pauses at human approval checkpoints—so you can edit chapter outlines, request section revisions, customize visual themes and tokens in the Design Studio, and approve the final proof before PDF export.",
  },
  {
    q: "What makes the finished PDF look like a real publication?",
    a: "Instead of plain text dumped onto white pages, Flivix combines structured HTML, CSS, SVG diagrams, infographics, comparison cards, timelines, and custom editorial illustrations—rendered into a cohesive 10–40 page print-ready PDF.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="border-b-2 border-[#1B1C19] bg-[#FBF9F4] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div data-gsap="reveal-up" className="lg:col-span-4">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#93000B]">
              PRESS FAQ · TECHNICAL &amp; EDITORIAL
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-[#1B1C19]">
              Common Questions From Authors.
            </h2>
            <p className="mt-3 font-sans text-sm leading-relaxed text-[#474743]">
              Everything you need to know about source grounding, stateful
              checkpoints, Design Studio themes, pricing, and PDF publishing.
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
