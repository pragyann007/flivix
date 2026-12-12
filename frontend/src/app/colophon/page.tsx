import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function ColophonPage() {
  return (
    <div className="min-h-screen bg-[#FBF9F4] bg-press-grid text-[#1B1C19] flex flex-col">
      <header className="border-b-2 border-[#1B1C19] bg-[#FBF9F4] px-6 py-4">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#1B1C19] hover:text-[#93000B]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Flivix Landing</span>
          </Link>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#904D00]">
            PRESS COLOPHON
          </span>
        </div>
      </header>

      <main className="mx-auto flex-1 max-w-4xl px-6 py-16">
        <div className="border-2 border-[#1B1C19] bg-[#FFFFFF] p-8 shadow-[6px_6px_0px_#1B1C19] sm:p-12">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#93000B]">
            FLIVIX · EDITORIAL PRESS STUDIO
          </span>
          <h1 className="mt-3 font-display text-3xl font-bold text-[#1B1C19] sm:text-4xl">
            Your Knowledge Deserves More Than a Social Media Post.
          </h1>
          <p className="mt-5 font-sans text-base leading-relaxed text-[#474743]">
            Flivix is built around five editorial standards: creator identity
            matters, knowledge should be reusable, visual communication matters,
            AI assists while humans approve, and quality always beats volume.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 border-t-2 border-[#E4E2DD] pt-6 sm:grid-cols-2">
            <div className="border-2 border-[#1B1C19] bg-[#F5F3EE] p-4">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#00497F]">
                TYPOGRAPHY
              </div>
              <div className="mt-1 font-sans text-sm font-semibold">
                Playfair Display · Poppins · Spline Sans Mono
              </div>
            </div>
            <div className="border-2 border-[#1B1C19] bg-[#F5F3EE] p-4">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#904D00]">
                PUBLICATION OUTPUT
              </div>
              <div className="mt-1 font-sans text-sm font-semibold">
                10–40 Page Visual Editions (Print-Ready PDF)
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
