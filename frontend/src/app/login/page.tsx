"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Lock, ShieldCheck } from "lucide-react";
import { signInWithGoogle, syncBackendUser } from "@/lib/auth";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

function GoogleLogo() {
  return (
    <svg
      className="h-5 w-5 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const syncingRef = useRef(false);

  const [checkingSession, setCheckingSession] = useState(true);
  const [syncingProfile, setSyncingProfile] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const initAuth = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(
        window.location.hash.replace(/^#/, "")
      );
      const oauthError =
        urlParams.get("error_description") ||
        hashParams.get("error_description") ||
        urlParams.get("error") ||
        hashParams.get("error");

      if (!isSupabaseConfigured()) {
        await Promise.resolve();
        if (!active) return;
        if (oauthError) setError(oauthError);
        setCheckingSession(false);
        return;
      }

      const supabase = getSupabaseClient();

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, session) => {
        if (!active) return;
        if (
          (event === "SIGNED_IN" ||
            event === "INITIAL_SESSION" ||
            event === "TOKEN_REFRESHED") &&
          session?.access_token
        ) {
          void completeBackendSync(session.access_token);
        } else if (event === "SIGNED_OUT") {
          setCheckingSession(false);
          setSyncingProfile(false);
        }
      });

      unsubscribe = () => subscription.unsubscribe();

      try {
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (!active) return;
        if (sessionError) {
          setError(oauthError || sessionError.message);
          setCheckingSession(false);
          return;
        }
        if (data.session?.access_token) {
          await completeBackendSync(data.session.access_token);
        } else {
          if (oauthError) setError(oauthError);
          setCheckingSession(false);
        }
      } catch {
        if (active) {
          if (oauthError) setError(oauthError);
          setCheckingSession(false);
        }
      }
    };

    let unsubscribe: (() => void) | undefined;

    const completeBackendSync = async (accessToken: string) => {
      if (syncingRef.current || !active) return;
      syncingRef.current = true;
      setSyncingProfile(true);
      setError(null);

      const result = await syncBackendUser(accessToken);
      if (!active) return;

      if (!result.ok) {
        syncingRef.current = false;
        setSyncingProfile(false);
        setCheckingSession(false);
        setError(result.error);
        return;
      }

      router.replace("/dashboard");
    };

    void initAuth();

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [router]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setSubmitting(true);

    const res = await signInWithGoogle("/login");
    if (!res.ok) {
      setError(res.error);
      setSubmitting(false);
    }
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

      {/* Centered Login / Register Card */}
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
            Sign In or Register
          </h1>
          <p className="mt-2 font-sans text-sm leading-relaxed text-[#474743]">
            Access your reusable knowledge base, calibrate your Digital Persona,
            and publish interactive ebooks in Flivix Press Studio.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 border-2 border-[#BA1A1A] bg-[#FFDAD6] px-4 py-3 font-sans text-xs font-medium text-[#93000A]"
            >
              {error}
            </div>
          )}

          {checkingSession || syncingProfile ? (
            <div className="mt-7 flex items-center justify-center gap-3 border-2 border-[#1B1C19] bg-[#F5F3EE] px-5 py-4 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#1B1C19]">
              <Loader2
                className="h-4 w-4 animate-spin text-[#93000B]"
                aria-hidden="true"
              />
              <span>
                {syncingProfile
                  ? "Syncing Creator Profile..."
                  : "Checking Studio Session..."}
              </span>
            </div>
          ) : (
            <div className="mt-7 space-y-4">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={submitting}
                className="press-btn flex w-full cursor-pointer items-center justify-center gap-3 border-2 border-[#1B1C19] bg-[#FFFFFF] px-5 py-3.5 font-sans text-sm font-semibold text-[#1B1C19] hover:bg-[#F5F3EE] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin text-[#93000B]"
                      aria-hidden="true"
                    />
                    <span>Redirecting to Google...</span>
                  </>
                ) : (
                  <>
                    <GoogleLogo />
                    <span>Continue with Google</span>
                  </>
                )}
              </button>

              <div className="flex items-start gap-2.5 border-2 border-[#1B1C19] bg-[#F5F3EE] p-3.5">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]"
                  aria-hidden="true"
                />
                <p className="font-sans text-xs leading-relaxed text-[#474743]">
                  New to Flivix? Signing in with Google automatically creates
                  your Press Studio account and isolates your knowledge base.
                </p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
