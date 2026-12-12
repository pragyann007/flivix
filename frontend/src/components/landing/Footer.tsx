"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const FOOTER_COLUMNS = [
  {
    heading: "Product",
    links: [
      { label: "Why Flivix", href: "#why-flivix" },
      { label: "The Proofing Table", href: "#how-it-works" },
      { label: "Press Pricing", href: "#pricing" },
      { label: "1st Book Free", href: "#waitlist" },
    ],
  },
  {
    heading: "Workflow & Craft",
    links: [
      { label: "Knowledge Ingestion", href: "#why-flivix" },
      { label: "Digital Persona", href: "#why-flivix" },
      { label: "Human Checkpoints", href: "#how-it-works" },
      { label: "Visual PDF Engine", href: "#how-it-works" },
    ],
  },
  {
    heading: "Creator Niches",
    links: [
      { label: "Health & Wellness", href: "#niches" },
      { label: "Science & Education", href: "#niches" },
      { label: "Food & Cooking", href: "#niches" },
      { label: "Dental & Healthcare", href: "#niches" },
    ],
  },
  {
    heading: "Resources",
    links: [
      { label: "Author FAQ", href: "#faq" },
      { label: "Press Colophon", href: "/colophon", isRoute: true },
      { label: "Early Access", href: "#waitlist" },
      { label: "Back to Top", href: "#top" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="bg-[#1B1C19] text-[#E4E2DD]">
      {/* Top Colophon & Early-Access Strip */}
      <div
        data-gsap="footer-reveal"
        className="border-b border-[#474743] bg-[#131411]"
      >
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="max-w-xl">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#FE932C]">
              COLOPHON · FLIVIX — YOUR KNOWLEDGE DESERVES MORE THAN A SOCIAL MEDIA POST
            </span>
            <p className="mt-2 font-display text-xl font-bold text-[#FBF9F4] sm:text-2xl">
              Turn your scripts, lectures, and notes into a 10–40 page edition.
            </p>
          </div>
          <a
            href="#waitlist"
            className="inline-flex items-center gap-2 border-2 border-[#FBF9F4] bg-[#93000B] px-5 py-2.5 font-sans text-xs font-semibold uppercase tracking-wider text-white shadow-[4px_4px_0px_#FBF9F4] transition-transform duration-100 hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5"
          >
            <span>Start 1st Book Free</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Multi-Column Directory */}
      <div
        data-gsap="footer-reveal"
        className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Brand Summary Column */}
          <div className="lg:col-span-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center border-2 border-[#FBF9F4] bg-[#93000B] font-display text-xl font-bold text-white">
                F
              </div>
              <div>
                <div className="font-display text-xl font-bold leading-none text-[#FBF9F4]">
                  Flivix
                </div>
                <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#ACABA7]">
                  PRESS STUDIO
                </div>
              </div>
            </div>
            <p className="mt-4 max-w-xs font-sans text-xs leading-relaxed text-[#C8C6C2]">
              An AI-powered publishing platform for educational and informational
              creators to turn existing content into structured, visually rich
              10–40 page digital publications.
            </p>
            <div className="mt-5 inline-block border border-[#474743] bg-[#131411] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#ACABA7]">
              1ST BOOK FREE · $19 USD FOR 2 BOOKS
            </div>
          </div>

          {/* 4 Link Columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading}>
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FE932C]">
                  {col.heading}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      {"isRoute" in link && link.isRoute ? (
                        <Link
                          href={link.href}
                          className="font-sans text-xs text-[#C8C6C2] transition-colors hover:text-[#FBF9F4]"
                        >
                          {link.label}
                        </Link>
                      ) : (
                        <a
                          href={link.href}
                          className="font-sans text-xs text-[#C8C6C2] transition-colors hover:text-[#FBF9F4]"
                        >
                          {link.label}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Copyright & Technical Colophon Bar */}
      <div className="border-t border-[#474743] bg-[#131411]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 py-5 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <span className="font-mono text-[11px] text-[#ACABA7]">
            © 2026 FLIVIX PRESS STUDIO. ALL RIGHTS RESERVED.
          </span>
          <span className="font-mono text-[11px] text-[#ACABA7]">
            TYPESET IN PLAYFAIR DISPLAY, POPPINS &amp; SPLINE SANS MONO
          </span>
        </div>
      </div>
    </footer>
  );
}
