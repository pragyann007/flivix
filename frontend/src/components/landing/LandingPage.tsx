"use client";

import React, { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Navbar } from "./Navbar";
import { HeroSection } from "./HeroSection";
import { ComparisonSection } from "./ComparisonSection";
import { ProofingTableSection } from "./ProofingTableSection";
import { PricingSection } from "./PricingSection";
import { NichesSection } from "./NichesSection";
import { FaqSection } from "./FaqSection";
import { WaitlistSection } from "./WaitlistSection";
import { Footer } from "./Footer";

export function LandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // 1. Above-the-fold centered hero staggered entrance
        gsap.from('[data-gsap="hero-stagger"]', {
          y: 24,
          opacity: 0,
          duration: 0.65,
          delay: 0.25,
          stagger: 0.09,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });

        // 2. Scroll-linked reading progress rule in sticky header
        gsap.to('[data-gsap="scroll-progress"]', {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: rootRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.2,
          },
        });

        // 3. Subtle scrubbed registration rules in hero
        gsap.to('[data-gsap="hero-rule-left"]', {
          y: 36,
          ease: "none",
          scrollTrigger: {
            trigger: "#top",
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });

        gsap.to('[data-gsap="hero-rule-right"]', {
          y: -36,
          ease: "none",
          scrollTrigger: {
            trigger: "#top",
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });

        // 4. Scroll-triggered section headers & text blocks
        gsap.utils.toArray<HTMLElement>('[data-gsap="reveal-up"]').forEach((el) => {
          gsap.from(el, {
            y: 26,
            opacity: 0,
            duration: 0.6,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: el,
              start: "top 86%",
              once: true,
            },
          });
        });

        // 5. Scroll-triggered editorial cards, pricing tiers & stage frames
        gsap.utils.toArray<HTMLElement>('[data-gsap="reveal-card"]').forEach((card, index) => {
          gsap.from(card, {
            y: 28,
            opacity: 0,
            duration: 0.55,
            delay: (index % 3) * 0.06,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: card,
              start: "top 88%",
              once: true,
            },
          });
        });

        // 6. Scroll-triggered footer sections
        gsap.utils.toArray<HTMLElement>('[data-gsap="footer-reveal"]').forEach((block) => {
          gsap.from(block, {
            y: 20,
            opacity: 0,
            duration: 0.55,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: block,
              start: "top 92%",
              once: true,
            },
          });
        });
      });
    }, rootRef);

    return () => {
      ctx.revert();
      mm.revert();
    };
  }, []);

  return (
    <div ref={rootRef} className="min-h-screen flex flex-col bg-[#FBF9F4] text-[#1B1C19]">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <ComparisonSection />
        <ProofingTableSection />
        <PricingSection />
        <NichesSection />
        <FaqSection />
        <WaitlistSection />
      </main>
      <Footer />
    </div>
  );
}
