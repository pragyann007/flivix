"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AuthSession, getSession, resolveAuthSession } from "@/lib/auth";
import { CreatorAvatar } from "@/components/studio/CreatorAvatar";

export function Navbar() {
  const [session, setSession] = useState<AuthSession | null>(null);

  useEffect(() => {
    let active = true;

    const loadSession = async () => {
      const cached = getSession();
      if (cached && active) {
        setSession(cached);
      }
      const resolved = await resolveAuthSession();
      if (active) {
        setSession(resolved);
      }
    };

    void loadSession();
    return () => {
      active = false;
    };
  }, []);
  return (
    <header className="sticky top-0 z-50 w-full bg-[#FBF9F4]/95 backdrop-blur-xs border-b-2 border-[#1B1C19]">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand Mark */}
        <a
          href="#top"
          className="group flex items-center gap-3 focus:outline-none"
          aria-label="Flivix Home"
        >
          <div className="flex h-10 w-10 items-center justify-center border-2 border-[#1B1C19] bg-[#93000B] text-white font-display text-xl font-bold shadow-[2px_2px_0px_#1B1C19] transition-transform duration-100 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5">
            F
          </div>
          <div className="flex flex-col">
            <span className="font-display text-xl font-bold leading-none tracking-tight text-[#1B1C19]">
              Flivix
            </span>
            <span className="mt-1 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#474743]">
              PRESS STUDIO
            </span>
          </div>
        </a>

        {/* Section Anchor Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 lg:flex"
        >
          <a
            href="#why-flivix"
            className="font-sans text-[13px] font-semibold text-[#1B1C19] transition-colors hover:text-[#93000B]"
          >
            Why Flivix
          </a>
          <a
            href="#how-it-works"
            className="font-sans text-[13px] font-semibold text-[#1B1C19] transition-colors hover:text-[#93000B]"
          >
            How It Works
          </a>
          <a
            href="#pricing"
            className="font-sans text-[13px] font-semibold text-[#1B1C19] transition-colors hover:text-[#93000B]"
          >
            Pricing
          </a>
          <a
            href="#niches"
            className="font-sans text-[13px] font-semibold text-[#1B1C19] transition-colors hover:text-[#93000B]"
          >
            Creator Niches
          </a>
          <a
            href="#faq"
            className="font-sans text-[13px] font-semibold text-[#1B1C19] transition-colors hover:text-[#93000B]"
          >
            FAQ
          </a>
        </nav>

        {/* Brutalist Press CTAs */}
        <div className="flex items-center gap-3">
          {session ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2.5 border-2 border-[#1B1C19] bg-[#FFFFFF] px-3 py-1.5 font-sans text-[12px] font-semibold text-[#1B1C19] shadow-[2px_2px_0px_#1B1C19] transition-colors hover:bg-[#F5F3EE]"
            >
              <CreatorAvatar
                username={session.username}
                avatarUrl={session.avatarUrl}
                sizeClass="h-6 w-6"
                textClass="text-xs"
              />
              <span className="hidden sm:inline max-w-[140px] truncate">
                {session.username}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#93000B]">
                Studio
              </span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center justify-center border-2 border-[#1B1C19] bg-[#FFFFFF] px-3.5 py-2 font-mono text-[12px] font-semibold uppercase tracking-wider text-[#1B1C19] transition-colors hover:bg-[#F5F3EE]"
            >
              Studio Login
            </Link>
          )}
          <a
            href={session ? "/dashboard" : "#pricing"}
            className="press-btn inline-flex items-center justify-center gap-2 border-2 border-[#1B1C19] bg-[#93000B] px-4 py-2 font-sans text-[13px] font-semibold text-white hover:bg-[#B91C1C]"
          >
            <span>{session ? "Open Press Studio" : "Publish 1st Book Free"}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Scroll-linked reading progress rule */}
      <div className="h-[3px] w-full bg-[#E4E2DD] overflow-hidden">
        <div
          data-gsap="scroll-progress"
          className="h-full w-full origin-left scale-x-0 bg-[#93000B]"
        />
      </div>
    </header>
  );
}
