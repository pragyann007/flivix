"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, KeyRound, Lock } from "lucide-react";
import {
  DEMO_CREDENTIALS,
  getSession,
  loginWithCredentials,
} from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const existing = getSession();
    if (existing) {
      router.replace("/dashboard");
    }
  }, [router]);

  const handleFillDemo = () => {
    setUsername(DEMO_CREDENTIALS.username);
    setPassword(DEMO_CREDENTIALS.password);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const result = loginWithCredentials(username, password);
    if (!result.ok) {
      setError(result.error);
      setSubmitting(false);
      return;
    }

    router.push("/onboarding");
  };

  return (
    <div className="min-h-screen bg-[#FBF9F4] bg-press-grid text-[#1B1C19] flex flex-col">
      {/* Top Bar */}
      <header className="border-b-2 border-[#1B1C19] bg-[#FBF9F4] px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link href="/" className="group flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center border-2 border-[#1B1C19] bg-[#93000B] font-display text-lg font-bold text-white shadow-[2px_2px_0px_#1B1C19]">
              F
            </div>
            <div>
              <span className="font-display text-lg font-bold text-[#1B1C19]">
                Flivix
              </span>
              <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#474743]">
                PRESS STUDIO
              </span>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#1B1C19] hover:text-[#93000B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Landing</span>
          </Link>
        </div>
      </header>

      {/* Centered Login Card */}
      <main className="flex flex-1 items-center justify-center px-4 py-14 sm:px-6">
        <div className="w-full max-w-md border-2 border-[#1B1C19] bg-[#FFFFFF] p-7 shadow-[6px_6px_0px_#1B1C19] sm:p-9">
          <div className="flex items-center justify-between border-b-2 border-[#E4E2DD] pb-4">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#93000B]">
              STUDIO ACCESS GATE
            </span>
            <span className="inline-flex items-center gap-1 rounded-[2px] border border-[#1B1C19] bg-[#FEF3C7] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#78350F]">
              <Lock className="h-3 w-3" aria-hidden="true" />
              CREATOR AUTH
            </span>
          </div>

          <h1 className="mt-5 font-display text-3xl font-bold leading-tight text-[#1B1C19]">
            Sign In to Flivix Press Studio
          </h1>
          <p className="mt-2 font-sans text-sm leading-relaxed text-[#474743]">
            Access your reusable knowledge base, inspect your Digital Persona,
            and ingest new sources.
          </p>

          {/* Fill Demo Credentials Helper */}
          <div className="mt-5 flex items-center justify-between gap-3 border-2 border-[#1B1C19] bg-[#F5F3EE] p-3.5">
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#00497F]">
                DEMO CREATOR ACCOUNT
              </div>
              <div className="mt-0.5 font-mono text-xs text-[#1B1C19]">
                Sushant · User ID: 3
              </div>
            </div>
            <button
              type="button"
              onClick={handleFillDemo}
              className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#1B1C19] bg-[#FFFFFF] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1B1C19] shadow-[2px_2px_0px_#1B1C19] transition-transform duration-100 hover:bg-[#FEF3C7] active:translate-x-[1px] active:translate-y-[1px]"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#904D00]" aria-hidden="true" />
              <span>Fill Demo Credentials</span>
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 border-2 border-[#BA1A1A] bg-[#FFDAD6] px-4 py-3 font-sans text-xs font-medium text-[#93000A]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="studio-username"
                className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#1B1C19]"
              >
                Username
              </label>
              <input
                id="studio-username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Sushant"
                className="mt-1.5 w-full border-2 border-[#1B1C19] bg-[#FBF9F4] px-3.5 py-2.5 font-sans text-sm text-[#1B1C19] placeholder:text-[#474743]/60 focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#93000B]"
              />
            </div>

            <div>
              <label
                htmlFor="studio-password"
                className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#1B1C19]"
              >
                Password
              </label>
              <input
                id="studio-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full border-2 border-[#1B1C19] bg-[#FBF9F4] px-3.5 py-2.5 font-sans text-sm text-[#1B1C19] placeholder:text-[#474743]/60 focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#93000B]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="press-btn mt-2 flex w-full cursor-pointer items-center justify-center gap-2 border-2 border-[#1B1C19] bg-[#93000B] px-5 py-3 font-sans text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
            >
              <span>{submitting ? "Entering Studio..." : "Enter Press Studio"}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
