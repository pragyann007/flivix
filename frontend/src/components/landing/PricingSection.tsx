"use client";

import React from "react";
import { ArrowRight, Check } from "lucide-react";

const TIERS = [
  {
    code: "EDITION 01",
    name: "First Book Free",
    price: "$0",
    unit: "1ST PUBLICATION FREE",
    badge: "NO UPFRONT CARD WALL",
    featured: false,
    description:
      "Test the full editorial press flow on your first 10–40 page publication before committing a dollar.",
    inclusions: [
      "1 Complete Digital Publication (10–40 pages)",
      "Knowledge Ingestion (PDF, DOCX, TXT, notes)",
      "1 Digital Persona Voice Profile",
      "All 3 Human Approval Checkpoints",
      "Print-Ready PDF Export",
    ],
    cta: "Start 1st Book Free",
  },
  {
    code: "CREATOR BUNDLE",
    name: "Creator Press Pack",
    price: "$19",
    unit: "USD · FOR 2 BOOKS",
    badge: "MOST POPULAR",
    featured: true,
    description:
      "Built for educational creators turning lecture series, YouTube scripts, and essays into flagship lead magnets or paid guides.",
    inclusions: [
      "2 Full Digital Publications (10–40 pages each)",
      "Reusable Personal Knowledge Base",
      "Digital Persona + Custom Theme Studio",
      "Custom SVG Diagrams, Cards & Timelines",
      "Unlimited Section Revisions at Checkpoints",
    ],
    cta: "Claim 2 Books for $19",
  },
  {
    code: "IMPRINT SERIES",
    name: "Studio Imprint Pack",
    price: "$49",
    unit: "USD · FOR 6 BOOKS",
    badge: "BEST PER-BOOK VALUE",
    featured: false,
    description:
      "For cohort educators, healthcare practices, and research studios publishing an entire multi-book curriculum.",
    inclusions: [
      "6 Full Digital Publications (10–40 pages each)",
      "Multi-Source Knowledge Pool Across Books",
      "Multiple Digital Personas & Theme Presets",
      "Priority Proofing & Visual Illustration Engine",
      "Commercial Print-Ready PDF Rights",
    ],
    cta: "Reserve Studio Pack",
  },
];

export function PricingSection() {
  return (
    <section
      id="pricing"
      className="border-b-2 border-[#1B1C19] bg-[#FBF9F4] bg-press-grid py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Centered Pricing Header */}
        <div
          data-gsap="reveal-up"
          className="mx-auto mb-14 max-w-3xl text-center"
        >
          <span className="inline-block border-2 border-[#1B1C19] bg-[#FEF3C7] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#78350F]">
            PRESS SHEET PRICING · TRANSPARENT PER-BOOK EDITIONS
          </span>
          <h2 className="mt-4 font-display text-3xl font-bold leading-tight text-[#1B1C19] sm:text-4xl">
            Publish Your First Book Free. Pay Only When You Press More.
          </h2>
          <p className="mt-4 font-sans text-base leading-relaxed text-[#474743]">
            No bloated monthly subscriptions for unused seats. Start with your
            first 10–40 page edition free, then pick up 2 full publications for
            $19 USD.
          </p>
        </div>

        {/* 3-Column Brutalist Press Pricing Grid */}
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3">
          {TIERS.map((tier) => (
            <article
              key={tier.code}
              data-gsap="reveal-card"
              className={`flex flex-col justify-between border-2 border-[#1B1C19] p-7 sm:p-8 ${
                tier.featured
                  ? "border-t-4 border-t-[#93000B] bg-[#FFFFFF] shadow-[6px_6px_0px_#93000B]"
                  : "bg-[#FFFFFF] shadow-[4px_4px_0px_#1B1C19]"
              }`}
            >
              <div>
                {/* Top Spec Row */}
                <div className="flex items-center justify-between gap-2 border-b-2 border-[#E4E2DD] pb-4">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#474743]">
                    {tier.code}
                  </span>
                  <span
                    className={`rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                      tier.featured
                        ? "border-[#93000B] bg-[#93000B] text-white"
                        : "border-[#1B1C19] bg-[#F5F3EE] text-[#1B1C19]"
                    }`}
                  >
                    {tier.badge}
                  </span>
                </div>

                {/* Title & Price */}
                <h3 className="mt-5 font-display text-2xl font-bold text-[#1B1C19]">
                  {tier.name}
                </h3>

                <div className="mt-4 flex items-baseline gap-3">
                  <span className="font-display text-5xl font-bold tracking-tight text-[#1B1C19]">
                    {tier.price}
                  </span>
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#904D00]">
                    {tier.unit}
                  </span>
                </div>

                <p className="mt-4 font-sans text-sm leading-relaxed text-[#474743]">
                  {tier.description}
                </p>

                {/* Inclusions */}
                <ul className="mt-6 space-y-3 border-t-2 border-[#E4E2DD] pt-5">
                  {tier.inclusions.map((inc) => (
                    <li
                      key={inc}
                      className="flex items-start gap-2.5 font-sans text-xs font-medium leading-relaxed text-[#1B1C19]"
                    >
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border border-[#1B1C19] bg-[#DCFCE7]">
                        <Check
                          className="h-3 w-3 text-[#166534]"
                          aria-hidden="true"
                        />
                      </span>
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* CTA */}
              <div className="mt-8 pt-2">
                <a
                  href="#waitlist"
                  className={`press-btn flex w-full items-center justify-center gap-2 border-2 border-[#1B1C19] px-5 py-3.5 font-sans text-sm font-semibold ${
                    tier.featured
                      ? "bg-[#93000B] text-white hover:bg-[#B91C1C]"
                      : "bg-[#F5F3EE] text-[#1B1C19] hover:bg-[#EAE8E3]"
                  }`}
                >
                  <span>{tier.cta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
