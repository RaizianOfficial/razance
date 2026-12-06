"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { BrandMark } from "@/components/BrandMark";
import { ArrowRight } from "lucide-react";

export default function LoginPage() {
  const { user, loading, signInWithGoogle } = useAuth();
  const router = useRouter();
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) {
      router.replace("/dashboard");
    }
  }, [user, loading, router]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
      router.replace("/dashboard");
    } catch (err: unknown) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: string }).code)
          : "";
      if (code === "auth/popup-closed-by-user") {
        setError("Sign-in cancelled. Please try again.");
      } else if (code === "auth/popup-blocked") {
        setError("Pop-up blocked by your browser. Please allow pop-ups and retry.");
      } else {
        setError("Unable to sign in with Google right now. Please try again.");
      }
      setSigningIn(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-swiss-grid flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 animate-pulse">
          <BrandMark size={36} />
          <span className="text-xs uppercase tracking-widest text-[#737373]">
            Loading
          </span>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-swiss-grid flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm bg-white border-[1.5px] border-[#000000] rounded-[32px] p-8">
        {/* Top Swiss-grid header */}
        <div className="flex flex-col items-center text-center">
          <BrandMark size={44} className="mb-5" />
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0A0A0A]">
            RAZANCE Tracker
          </h1>
          <p className="mt-2 text-sm text-[#737373] leading-relaxed">
            Every rupee accounted for. Zero noise.
          </p>
        </div>

        {/* Hairline divider */}
        <div className="my-7 h-px bg-[#E5E5E5]" />

        {/* Error banner */}
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-[#DC2626]/25 bg-[#DC2626]/5 px-3.5 py-2.5 text-xs text-[#DC2626]"
          >
            {error}
          </div>
        )}

        {/* Single high-contrast Google sign-in button */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={signingIn}
          className="w-full min-h-[50px] flex items-center justify-center gap-3 rounded-[16px] bg-[#9B78FB] text-[#000000] border-[1.5px] border-[#000000] text-sm font-bold px-4 py-3 transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#000000"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#000000"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#000000"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#000000"
            />
          </svg>
          <span>{signingIn ? "Connecting..." : "Continue with Google"}</span>
          {!signingIn && <ArrowRight className="w-4 h-4" />}
        </button>

        {/* Minimalist attribution at bottom of auth card */}
        <div className="mt-7 pt-5 border-t border-[#F4F4F5] text-center">
          <a
            href="https://raizian.in"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-neutral-500 tracking-wide hover:text-[#0A0A0A] transition-colors"
          >
            Powered by Raizian.in
          </a>
        </div>
      </div>
    </main>
  );
}
