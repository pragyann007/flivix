"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Database, Eye, FolderOpen, LogOut, Sparkles, X } from "lucide-react";
import { AuthSession, logout } from "@/lib/auth";
import { CreatorAvatar } from "./CreatorAvatar";

export type StudioNavSection =
  | "knowledge"
  | "persona"
  | "ebooks"
  | "library"
  | "reader";

interface StudioSidebarProps {
  session: AuthSession;
  activeSection: StudioNavSection;
  onSelectSection: (section: StudioNavSection) => void;
  totalSources: number;
  totalChunks: number;
  totalBooks: number;
  personaSynced: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function StudioSidebar({
  session,
  activeSection,
  onSelectSection,
  totalSources,
  totalChunks,
  totalBooks,
  personaSynced,
  mobileOpen,
  onCloseMobile,
}: StudioSidebarProps) {
  const router = useRouter();

  const [loggingOut, setLoggingOut] = React.useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    await logout();
    router.replace("/login");
  };

  const sidebarContent = (
    <div className="flex h-full w-[240px] flex-col justify-between border-r-2 border-[#1B1C19] bg-[#F5F3EE]">
      <div>
        {/* Brand Header Block */}
        <div className="flex h-16 items-center justify-between border-b-2 border-[#1B1C19] px-4">
          <Link href="/" className="group flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center border-2 border-[#1B1C19] bg-[#93000B] font-display text-lg font-bold text-white shadow-[2px_2px_0px_#1B1C19] transition-transform duration-100 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5">
              F
            </div>
            <div>
              <div className="font-display text-lg font-bold leading-none text-[#1B1C19]">
                Flivix
              </div>
              <div className="mt-1 font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-[#474743]">
                PRESS STUDIO
              </div>
            </div>
          </Link>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation drawer"
            className="cursor-pointer p-1 text-[#1B1C19] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Studio Navigation Stages */}
        <div className="px-3.5 pt-5">
          <div className="mb-2.5 px-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#474743]">
            WORKSPACE
          </div>

          <nav aria-label="Studio workspace stages" className="space-y-2">
            <button
              type="button"
              onClick={() => {
                onSelectSection("knowledge");
                onCloseMobile();
              }}
              className={`flex w-full cursor-pointer items-center justify-between border-2 border-[#1B1C19] px-3 py-2.5 text-left transition-all duration-150 ${
                activeSection === "knowledge"
                  ? "bg-[#93000B] text-white shadow-[3px_3px_0px_#1B1C19]"
                  : "bg-[#FFFFFF] text-[#1B1C19] hover:bg-[#EAE8E3]"
              }`}
            >
              <span className="flex items-center gap-2.5 font-sans text-xs font-semibold">
                <Database className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>01 · Notes &amp; Files</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectSection("persona");
                onCloseMobile();
              }}
              className={`flex w-full cursor-pointer items-center justify-between border-2 border-[#1B1C19] px-3 py-2.5 text-left transition-all duration-150 ${
                activeSection === "persona"
                  ? "bg-[#93000B] text-white shadow-[3px_3px_0px_#1B1C19]"
                  : "bg-[#FFFFFF] text-[#1B1C19] hover:bg-[#EAE8E3]"
              }`}
            >
              <span className="flex items-center gap-2.5 font-sans text-xs font-semibold">
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>02 · Writing Voice</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectSection("ebooks");
                onCloseMobile();
              }}
              className={`flex w-full cursor-pointer items-center justify-between border-2 border-[#1B1C19] px-3 py-2.5 text-left transition-all duration-150 ${
                activeSection === "ebooks"
                  ? "bg-[#93000B] text-white shadow-[3px_3px_0px_#1B1C19]"
                  : "bg-[#FFFFFF] text-[#1B1C19] hover:bg-[#EAE8E3]"
              }`}
            >
              <span className="flex items-center gap-2.5 font-sans text-xs font-semibold">
                <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>03 · Book Studio</span>
              </span>
              <span className="rounded-[2px] border border-[#166534] bg-[#DCFCE7] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#14532D]">
                LIVE
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectSection("library");
                onCloseMobile();
              }}
              className={`flex w-full cursor-pointer items-center justify-between border-2 border-[#1B1C19] px-3 py-2.5 text-left transition-all duration-150 ${
                activeSection === "library"
                  ? "bg-[#93000B] text-white shadow-[3px_3px_0px_#1B1C19]"
                  : "bg-[#FFFFFF] text-[#1B1C19] hover:bg-[#EAE8E3]"
              }`}
            >
              <span className="flex items-center gap-2.5 font-sans text-xs font-semibold">
                <FolderOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>My Books</span>
              </span>
              <span
                className={`rounded-[2px] border px-1.5 py-0.5 font-mono text-[9px] font-semibold tabular-nums ${
                  activeSection === "library"
                    ? "border-white/40 bg-white/15 text-white"
                    : "border-[#1B1C19] bg-[#F5F3EE] text-[#1B1C19]"
                }`}
              >
                {totalBooks}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectSection("reader");
                onCloseMobile();
              }}
              className={`flex w-full cursor-pointer items-center justify-between border-2 border-[#1B1C19] px-3 py-2.5 text-left transition-all duration-150 ${
                activeSection === "reader"
                  ? "bg-[#166534] text-white shadow-[3px_3px_0px_#1B1C19]"
                  : "bg-[#FFFFFF] text-[#1B1C19] hover:bg-[#EAE8E3]"
              }`}
            >
              <span className="flex items-center gap-2.5 font-sans text-xs font-semibold">
                <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Reader &amp; Themes</span>
              </span>
            </button>
          </nav>
        </div>

        {/* Live Studio Telemetry Mini-Card */}
        <div className="mx-3.5 mt-6 border-2 border-[#1B1C19] bg-[#FFFFFF] p-3.5 shadow-[3px_3px_0px_#1B1C19]">
          <div className="border-b border-[#E4E2DD] pb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#00497F]">
            STUDIO SNAPSHOT
          </div>
          <dl className="mt-2.5 space-y-2 font-mono text-[11px]">
            <div className="flex items-center justify-between">
              <dt className="text-[#474743]">Saved Notes</dt>
              <dd className="font-semibold text-[#1B1C19] tabular-nums">
                {totalSources}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#474743]">Text Snippets</dt>
              <dd className="font-semibold text-[#1B1C19] tabular-nums">
                {totalChunks}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#474743]">Writing Voice</dt>
              <dd
                className={`rounded-[2px] border px-1.5 py-0.5 text-[9px] font-semibold uppercase ${
                  personaSynced || totalSources > 0
                    ? "border-[#166534] bg-[#DCFCE7] text-[#14532D]"
                    : "border-[#904D00] bg-[#FEF3C7] text-[#78350F]"
                }`}
              >
                {personaSynced || totalSources > 0 ? "SYNCED" : "PENDING"}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Bottom Creator Profile Dock */}
      <div className="border-t-2 border-[#1B1C19] bg-[#F0EEE9] p-3.5">
        <div className="flex items-center gap-3">
          <CreatorAvatar
            username={session.username}
            avatarUrl={session.avatarUrl}
            sizeClass="h-9 w-9"
            textClass="text-base"
          />
          <div className="min-w-0 flex-1">
            <div className="truncate font-sans text-xs font-semibold text-[#1B1C19]">
              {session.username}
            </div>
            <div className="truncate font-mono text-[10px] text-[#474743]">
              {session.email || `USER_ID: ${session.userId}`}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 border-2 border-[#1B1C19] bg-[#FFFFFF] px-3 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#1B1C19] shadow-[2px_2px_0px_#1B1C19] transition-colors hover:bg-[#FFDAD6] hover:text-[#93000A] disabled:opacity-60"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{loggingOut ? "SIGNING OUT..." : "LOG OUT"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Rail */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile Collapsible Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-[#1B1C19]/50"
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
