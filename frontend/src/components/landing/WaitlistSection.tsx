"use client";

import React, { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";

export function WaitlistSection() {
  const [email, setEmail] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setSubmittedEmail(trimmed);
    setEmail("");
  };

  return (
    <section
      id="waitlist"
      className="border-b-2 border-[#1B1C19] bg-[#F5F3EE] bg-press-grid py-20 sm:py-24"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div
          data-gsap="reveal-card"
          className="border-2 border-[#1B1C19] bg-[#FFFFFF] p-8 shadow-[6px_6px_0px_#1B1C19] sm:p-12"
        >
          <div className="flex flex-col items-center text-center">
            <span className="inline-block border-2 border-[#1B1C19] bg-[#FEF3C7] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#78350F]">
              PRESS DISPATCH · 1ST BOOK FREE
            </span>

            <h2 className="mt-5 max-w-2xl font-display text-3xl font-bold leading-tight text-[#1B1C19] sm:text-4xl">
              Start Your First 10–40 Page Publication Free.
            </h2>

            <p className="mt-4 max-w-xl font-sans text-sm leading-relaxed text-[#474743] sm:text-base">
              Enter your email to start your 1st 10–40 page publication
              free—complete with Knowledge Ingestion, Digital Persona, Design
              Studio themes, and Print-Ready PDF export.
            </p>

            {submittedEmail ? (
              <div className="mt-8 flex w-full max-w-lg flex-col items-center border-2 border-[#166534] bg-[#DCFCE7] px-6 py-5 text-center">
                <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#14532D]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  1ST BOOK PASS READY
                </div>
                <p className="mt-2 font-sans text-sm text-[#14532D]">
                  Your first free publication pass is queued for{" "}
                  <span className="font-mono font-semibold">{submittedEmail}</span>.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedEmail(null)}
                  className="mt-4 cursor-pointer font-mono text-[11px] font-semibold uppercase tracking-wider text-[#14532D] underline underline-offset-4"
                >
                  Use Another Email
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="mt-8 flex w-full max-w-lg flex-col gap-3 sm:flex-row"
              >
                <label htmlFor="start-book-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="start-book-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@studio.com"
                  className="w-full flex-1 border-2 border-[#1B1C19] bg-[#FBF9F4] px-4 py-3 font-mono text-sm text-[#1B1C19] placeholder:text-[#474743]/70 focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#93000B]"
                />
                <button
                  type="submit"
                  className="press-btn inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 border-2 border-[#1B1C19] bg-[#93000B] px-6 py-3 font-sans text-sm font-semibold text-white hover:bg-[#B91C1C]"
                >
                  <span>Start 1st Book Free</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            )}

            <div className="mt-6 font-mono text-[11px] uppercase tracking-[0.1em] text-[#474743]">
              1ST BOOK FREE · NO UPFRONT CARD WALL · THEN $19 USD FOR 2 BOOKS
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
