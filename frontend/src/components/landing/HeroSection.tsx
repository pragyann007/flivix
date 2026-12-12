"use client";

import React from "react";
import { ArrowRight, BookOpen } from "lucide-react";

const HERO_SPECS = [
  { code: "01", label: "KNOWLEDGE INGESTION", value: "PDF · DOCX · TXT · Rough Text" },
  { code: "02", label: "DIGITAL PERSONA", value: "Your Voice & Tone Locked" },
  { code: "03", label: "HUMAN CHECKPOINTS", value: "Stateful Stage Approvals" },
  { code: "04", label: "DESIGN STUDIO & PDF", value: "10–40 Page Visual Editions" },
];

export function HeroSection() {
  return (
    <section
      id="top"
      className="relative overflow-hidden border-b-2 border-[#1B1C19] bg-[#FBF9F4] bg-press-grid"
    >
      {/* Subtle scrubbed registration rules */}
      <div
        aria-hidden="true"
        data-gsap="hero-rule-left"
        className="pointer-events-none absolute left-6 top-10 hidden h-24 w-24 border-l-2 border-t-2 border-[#1B1C19]/25 lg:block"
      />
      <div
        aria-hidden="true"
        data-gsap="hero-rule-right"
        className="pointer-events-none absolute right-6 bottom-10 hidden h-24 w-24 border-r-2 border-b-2 border-[#93000B]/35 lg:block"
      />

      <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
        <div className="flex flex-col items-center text-center">
          {/* Centered Monospaced Eyebrow */}
          <div
            data-gsap="hero-stagger"
            className="mb-6 inline-flex items-center gap-2.5 border-2 border-[#1B1C19] bg-[#FFFFFF] px-3.5 py-1.5 shadow-[3px_3px_0px_#1B1C19]"
          >
            <span
              className="h-2 w-2 rounded-[2px] bg-[#93000B]"
              aria-hidden="true"
            />
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#1B1C19]">
              FLIVIX · YOUR KNOWLEDGE DESERVES MORE THAN A SOCIAL MEDIA POST
            </span>
          </div>

          {/* Centered Display Headline */}
          <h1
            data-gsap="hero-stagger"
            className="max-w-4xl font-display text-4xl font-bold leading-[1.08] tracking-[-0.02em] text-[#1B1C19] sm:text-5xl lg:text-[62px]"
          >
            Turn Your Knowledge Into{" "}
            <span className="text-[#93000B]">Something Worth</span> Publishing.
          </h1>

          {/* Centered Subtitle */}
          <p
            data-gsap="hero-stagger"
            className="mt-6 max-w-2xl font-sans text-base leading-relaxed text-[#474743] sm:text-lg"
          >
            You already have expertise scattered across YouTube scripts, blog
            posts, and lecture notes. Bring them into Flivix via PDF, DOCX,
            TXT, or direct rough text—and publish personalized, visually rich
            10–40 page editions with human-in-the-loop checkpoints and zero
            generic AI slop.
          </p>

          {/* Centered CTA Group */}
          <div
            data-gsap="hero-stagger"
            className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row"
          >
            <a
              href="#pricing"
              className="press-btn inline-flex items-center justify-center gap-2.5 border-2 border-[#1B1C19] bg-[#93000B] px-7 py-3.5 font-sans text-sm font-semibold text-white hover:bg-[#B91C1C]"
            >
              <span>Publish Your 1st Book Free</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="#how-it-works"
              className="press-btn inline-flex items-center justify-center gap-2.5 border-2 border-[#1B1C19] bg-[#FFFFFF] px-7 py-3.5 font-sans text-sm font-semibold text-[#1B1C19] hover:bg-[#F5F3EE]"
            >
              <BookOpen className="h-4 w-4 text-[#00497F]" aria-hidden="true" />
              <span>See the Proofing Table</span>
            </a>
          </div>

          {/* Centered Colophon / Press Spec Strip */}
          <div
            data-gsap="hero-stagger"
            className="mt-14 grid w-full max-w-4xl grid-cols-1 border-2 border-[#1B1C19] bg-[#FFFFFF] shadow-[4px_4px_0px_#1B1C19] sm:grid-cols-2 lg:grid-cols-4"
          >
            {HERO_SPECS.map((spec, idx) => (
              <div
                key={spec.code}
                className={`flex flex-col items-center px-4 py-4 text-center ${
                  idx < HERO_SPECS.length - 1
                    ? "border-b-2 border-[#1B1C19] lg:border-b-0 lg:border-r-2"
                    : ""
                } ${idx === 1 ? "sm:border-r-0 lg:border-r-2" : ""} ${
                  idx === 0 ? "sm:border-r-2" : ""
                } ${idx === 2 ? "sm:border-b-0 sm:border-r-2" : ""}`}
              >
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#904D00]">
                  {spec.code} · {spec.label}
                </span>
                <span className="mt-1 font-sans text-[13px] font-semibold text-[#1B1C19]">
                  {spec.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
