"use client";

import React, { useState } from "react";
import { AuthSession } from "@/lib/auth";
import { StudioNavSection, StudioSidebar } from "./StudioSidebar";
import { StudioTopbar } from "./StudioTopbar";

interface StudioShellProps {
  session: AuthSession;
  activeSection: StudioNavSection;
  onSelectSection: (section: StudioNavSection) => void;
  totalSources: number;
  totalChunks: number;
  totalBooks: number;
  personaSynced: boolean;
  onQuickAddSource: () => void;
  children: React.ReactNode;
}

export function StudioShell({
  session,
  activeSection,
  onSelectSection,
  totalSources,
  totalChunks,
  totalBooks,
  personaSynced,
  onQuickAddSource,
  children,
}: StudioShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-[#FBF9F4] text-[#1B1C19]">
      <StudioSidebar
        session={session}
        activeSection={activeSection}
        onSelectSection={onSelectSection}
        totalSources={totalSources}
        totalChunks={totalChunks}
        totalBooks={totalBooks}
        personaSynced={personaSynced}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col bg-[#FBF9F4] bg-press-grid">
        <StudioTopbar
          session={session}
          activeSection={activeSection}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onQuickAddSource={onQuickAddSource}
        />

        <main className="flex-1 px-4 py-7 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
