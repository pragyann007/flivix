"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";

interface PressTransitionContextValue {
  navigateWithPress: (href: string) => void;
  isLoaderActive: boolean;
}

const PressTransitionContext = createContext<PressTransitionContextValue>({
  navigateWithPress: () => {},
  isLoaderActive: false,
});

export function usePressTransition() {
  return useContext(PressTransitionContext);
}

const QUOTE_WORDS = [
  "Flivix",
  "—",
  "Your",
  "knowledge",
  "deserves",
  "more",
  "than",
  "a",
  "social",
  "media",
  "post.",
];

export function PressTransitionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const curtainRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const wordsRef = useRef<HTMLSpanElement[]>([]);

  const [isVisible, setIsVisible] = useState(true);
  const [runKey, setRunKey] = useState(0);
  const previousPathRef = useRef<string>(pathname);
  const pendingHrefRef = useRef<string | null>(null);

  const setWordRef = (el: HTMLSpanElement | null, index: number) => {
    if (el) {
      wordsRef.current[index] = el;
    }
  };

  // Trigger loader when pathname changes via Next.js router
  useEffect(() => {
    if (previousPathRef.current !== pathname) {
      previousPathRef.current = pathname;
      setIsVisible(true);
      setRunKey((k) => k + 1);
    }
  }, [pathname]);

  useLayoutEffect(() => {
    if (!isVisible) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      if (counterRef.current) counterRef.current.textContent = "100%";
      const timer = window.setTimeout(() => setIsVisible(false), 0);
      return () => window.clearTimeout(timer);
    }

    const ctx = gsap.context(() => {
      const counter = { value: 0 };

      gsap.set(curtainRef.current, { yPercent: 0, autoAlpha: 1 });
      gsap.set(progressBarRef.current, { scaleX: 0 });
      gsap.set(wordsRef.current, { y: 18, opacity: 0 });

      const tl = gsap.timeline({
        onComplete: () => {
          setIsVisible(false);
          if (pendingHrefRef.current) {
            const target = pendingHrefRef.current;
            pendingHrefRef.current = null;
            router.push(target);
          }
        },
      });

      // Staggered editorial quote reveal
      tl.to(wordsRef.current, {
        y: 0,
        opacity: 1,
        duration: 0.42,
        stagger: 0.035,
        ease: "power3.out",
      });

      // Mechanical 0% -> 100% counter & progress rule
      tl.to(
        counter,
        {
          value: 100,
          duration: 0.95,
          ease: "power2.inOut",
          onUpdate: () => {
            const pct = Math.round(counter.value);
            if (counterRef.current) {
              counterRef.current.textContent = `${pct}%`;
            }
          },
        },
        0.1
      );

      tl.to(
        progressBarRef.current,
        {
          scaleX: 1,
          duration: 0.95,
          ease: "power2.inOut",
        },
        0.1
      );

      // Brief hold at 100% then curtain lift
      tl.to(curtainRef.current, {
        yPercent: -100,
        duration: 0.6,
        delay: 0.12,
        ease: "power3.inOut",
      });
    }, curtainRef);

    return () => {
      ctx.revert();
    };
  }, [isVisible, runKey, router]);

  const navigateWithPress = useCallback(
    (href: string) => {
      if (href.startsWith("#")) {
        const el = document.querySelector(href);
        el?.scrollIntoView({ behavior: "smooth" });
        return;
      }
      if (href === pathname) return;
      pendingHrefRef.current = href;
      setIsVisible(true);
      setRunKey((k) => k + 1);
    },
    [pathname]
  );

  return (
    <PressTransitionContext.Provider
      value={{ navigateWithPress, isLoaderActive: isVisible }}
    >
      {isVisible && (
        <div
          ref={curtainRef}
          aria-live="polite"
          aria-label="Flivix Press Studio loading"
          className="fixed inset-0 z-[100] flex flex-col justify-between border-b-4 border-[#1B1C19] bg-[#FBF9F4] bg-press-grid px-6 py-8 sm:px-12 sm:py-10"
        >
          {/* Top Press Registration Bar */}
          <div className="flex items-center justify-between border-b-2 border-[#1B1C19] pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center border-2 border-[#1B1C19] bg-[#93000B] font-display text-lg font-bold text-white shadow-[2px_2px_0px_#1B1C19]">
                F
              </div>
              <span className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[#1B1C19]">
                FLIVIX · EDITORIAL PRESS STUDIO
              </span>
            </div>
            <span className="hidden font-mono text-[11px] uppercase tracking-[0.14em] text-[#904D00] sm:inline-block">
              SETTING TYPE · ARCHIVAL EDITION
            </span>
          </div>

          {/* Center Quote & Live 0% -> 100% Counter */}
          <div className="mx-auto flex w-full max-w-4xl flex-col items-center text-center">
            <div className="mb-6 inline-flex items-center gap-2 border-2 border-[#1B1C19] bg-[#FEF3C7] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#78350F]">
              <span className="h-2 w-2 bg-[#93000B]" aria-hidden="true" />
              PRESS PROOF INITIALIZATION
            </div>

            <blockquote className="font-display text-2xl font-bold leading-snug text-[#1B1C19] sm:text-4xl lg:text-5xl">
              {QUOTE_WORDS.map((word, index) => (
                <span
                  key={`${word}-${index}`}
                  ref={(el) => setWordRef(el, index)}
                  className={`mr-[0.26em] inline-block ${
                    word === "Flivix" ? "text-[#93000B]" : ""
                  }`}
                >
                  {word}
                </span>
              ))}
            </blockquote>

            {/* Mechanical Progress Rule + Counter */}
            <div className="mt-10 w-full max-w-md">
              <div className="mb-2 flex items-center justify-between font-mono text-xs font-medium uppercase tracking-[0.12em] text-[#474743]">
                <span>INK &amp; PAPER CALIBRATION</span>
                <span
                  ref={counterRef}
                  className="text-lg font-semibold text-[#1B1C19] tabular-nums"
                >
                  0%
                </span>
              </div>
              <div className="h-3 w-full border-2 border-[#1B1C19] bg-[#F0EEE9] p-0.5">
                <div
                  ref={progressBarRef}
                  className="h-full w-full origin-left scale-x-0 bg-[#93000B]"
                />
              </div>
            </div>
          </div>

          {/* Bottom Colophon Spec */}
          <div className="flex items-center justify-between border-t-2 border-[#1B1C19] pt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#474743]">
            <span>10–40 PAGE PUBLICATIONS</span>
            <span>HUMAN-IN-THE-LOOP EDITION</span>
          </div>
        </div>
      )}
      {children}
    </PressTransitionContext.Provider>
  );
}
