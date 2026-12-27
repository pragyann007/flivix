"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, Database, LogOut } from "lucide-react";
import { AuthSession, logout } from "@/lib/auth";
import { CreatorAvatar } from "./CreatorAvatar";

export function StudioHeader({ session }: { session: AuthSession }) {
  const pathname = usePathname();
  const router = useRouter();

  const [loggingOut, setLoggingOut] = React.useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    await logout();
    router.replace("/login");
  };

  return (
    <header className="sticky top-0 z-40 border-b-2 border-[#1B1C19] bg-[#FBF9F4]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <div className="flex items-center gap-4">
          <Link href="/" className="group flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center border-2 border-[#1B1C19] bg-[#93000B] font-display text-xl font-bold text-white shadow-[2px_2px_0px_#1B1C19] transition-transform duration-100 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5">
              F
            </div>
            <div>
              <div className="font-display text-xl font-bold leading-none text-[#1B1C19]">
                Flivix
              </div>
              <div className="mt-1 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#474743]">
                PRESS STUDIO
              </div>
            </div>
          </Link>

          <span className="hidden h-6 w-[2px] bg-[#C8C6C2] md:inline-block" />

          {/* Studio Stage Tabs */}
          <nav
            aria-label="Studio sections"
            className="hidden items-center gap-2 md:flex"
          >
            <Link
              href="/onboarding"
              className={`inline-flex items-center gap-2 border-2 border-[#1B1C19] px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors ${
                pathname === "/onboarding"
                  ? "bg-[#93000B] text-white shadow-[2px_2px_0px_#1B1C19]"
                  : "bg-[#FFFFFF] text-[#1B1C19] hover:bg-[#F5F3EE]"
              }`}
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              <span>01 · Knowledge Onboarding</span>
            </Link>
            <Link
              href="/dashboard"
              className={`inline-flex items-center gap-2 border-2 border-[#1B1C19] px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors ${
                pathname === "/dashboard"
                  ? "bg-[#93000B] text-white shadow-[2px_2px_0px_#1B1C19]"
                  : "bg-[#FFFFFF] text-[#1B1C19] hover:bg-[#F5F3EE]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>02 · Creator Dashboard</span>
            </Link>
          </nav>
        </div>

        {/* Creator Session & Logout */}
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2.5 border-2 border-[#1B1C19] bg-[#F5F3EE] px-3 py-1.5 sm:flex">
            <CreatorAvatar
              username={session.username}
              avatarUrl={session.avatarUrl}
              sizeClass="h-7 w-7"
              textClass="text-xs"
            />
            <div className="leading-none">
              <div className="font-sans text-xs font-semibold text-[#1B1C19]">
                {session.username}
              </div>
              <div className="mt-0.5 max-w-[160px] truncate font-mono text-[10px] text-[#474743]">
                {session.email || `USER_ID: ${session.userId}`}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="press-btn inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#1B1C19] bg-[#FFFFFF] px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#1B1C19] hover:bg-[#F5F3EE] disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5 text-[#93000B]" aria-hidden="true" />
            <span>{loggingOut ? "Signing Out..." : "Log Out"}</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="flex border-t-2 border-[#1B1C19] bg-[#F5F3EE] md:hidden">
        <Link
          href="/onboarding"
          className={`flex-1 py-2 text-center font-mono text-[11px] font-semibold uppercase tracking-wider ${
            pathname === "/onboarding"
              ? "bg-[#93000B] text-white"
              : "text-[#1B1C19]"
          }`}
        >
          01 Onboarding
        </Link>
        <Link
          href="/dashboard"
          className={`flex-1 border-l-2 border-[#1B1C19] py-2 text-center font-mono text-[11px] font-semibold uppercase tracking-wider ${
            pathname === "/dashboard"
              ? "bg-[#93000B] text-white"
              : "text-[#1B1C19]"
          }`}
        >
          02 Dashboard
        </Link>
      </div>
    </header>
  );
}
