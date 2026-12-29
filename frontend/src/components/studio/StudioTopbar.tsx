"use client";

import React from "react";
import { Menu, Plus } from "lucide-react";
import { AuthSession } from "@/lib/auth";
import { CreatorAvatar } from "./CreatorAvatar";
import { StudioNavSection } from "./StudioSidebar";

interface StudioTopbarProps {
  session: AuthSession;
  activeSection: StudioNavSection;
  onOpenMobileMenu: () => void;
  onQuickAddSource: () => void;
}

export function StudioTopbar({
  session,
  activeSection,
  onOpenMobileMenu,
  onQuickAddSource,
}: StudioTopbarProps) {
  const breadcrumbLabel =
    activeSection === "ebooks"
      ? "BOOK STUDIO / 03 · WRITE & DESIGN"
      : activeSection === "library"
        ? "BOOK STUDIO / MY BOOKS"
        : activeSection === "reader"
          ? "BOOK STUDIO / READER & THEMES"
          : activeSection === "knowledge"
            ? "BOOK STUDIO / 01 · NOTES & FILES"
            : "BOOK STUDIO / 02 · WRITING VOICE";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b-2 border-[#1B1C19] bg-[#FBF9F4] px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open studio navigation"
          className="cursor-pointer border-2 border-[#1B1C19] bg-[#FFFFFF] p-1.5 text-[#1B1C19] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="border-2 border-[#1B1C19] bg-[#F5F3EE] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#1B1C19] sm:text-[11px]">
          {breadcrumbLabel}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 border-2 border-[#1B1C19] bg-[#FFFFFF] px-2.5 py-1 font-mono text-[11px] text-[#1B1C19] sm:flex">
          <CreatorAvatar
            username={session.username}
            avatarUrl={session.avatarUrl}
            sizeClass="h-6 w-6"
            textClass="text-xs"
          />
          <span className="max-w-[140px] truncate font-semibold">
            {session.username}
          </span>
          <span className="h-2 w-2 shrink-0 bg-[#166534]" aria-hidden="true" />
        </div>

        <button
          type="button"
          onClick={onQuickAddSource}
          className="press-btn inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#1B1C19] bg-[#93000B] px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-white hover:bg-[#B91C1C]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Notes</span>
        </button>
      </div>
    </header>
  );
}
