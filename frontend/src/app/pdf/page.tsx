import React, { Suspense } from "react";
import { FullPagePdfViewerClient } from "./FullPagePdfViewerClient";

export default function FullPagePdfViewerPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen w-screen items-center justify-center bg-[#1B1C19] font-mono text-xs uppercase tracking-widest text-[#FBF9F4]">
          Loading PDF Viewer...
        </div>
      }
    >
      <FullPagePdfViewerClient />
    </Suspense>
  );
}
