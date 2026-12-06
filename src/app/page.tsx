import React from "react";
import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import {
  LandingGoogleCta,
  LandingRedirectGuard,
} from "@/components/LandingClient";

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "RAZANCE Tracker",
    applicationCategory: "FinanceApplication",
    operatingSystem: "Web, Android, iOS",
    description:
      "Every rupee accounted for. Zero noise. Monthly isolated personal money & expense tracker in INR (₹) with CSV/JSON migration and real-time analytics.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "INR",
    },
    publisher: {
      "@type": "Organization",
      name: "Raizian.in",
      url: "https://raizian.in",
    },
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#000000] flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingRedirectGuard />

      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#000000]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BrandMark size={32} />
            <span className="text-base sm:text-lg font-extrabold tracking-tight text-[#000000]">
              RAZANCE
            </span>
            <span className="inline-flex items-center rounded-full bg-[#FDE6A5] border border-[#000000] px-2 py-0.5 text-[10px] font-bold tracking-widest text-[#000000] uppercase">
              TRACKER
            </span>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="https://raizian.in"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-block text-xs font-semibold text-[#737373] hover:text-[#000000] transition-colors"
            >
              Raizian.in
            </a>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#000000] text-[#FFFFFF] px-4 py-2 text-xs font-bold hover:bg-[#262626] transition-colors"
            >
              <span>Launch App →</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16">
        {/* Hero Section: Split Bento Layout */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center rounded-full bg-[#FDE6A5] border border-[#000000] px-3.5 py-1 text-[11px] font-bold tracking-widest text-[#000000] uppercase">
              POWERED BY RAIZIAN.IN
            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#000000] leading-[1.06]">
              Every rupee accounted for. Zero noise.
            </h1>

            <p className="text-base sm:text-lg text-[#525252] max-w-xl leading-relaxed">
              Monthly isolated expense tracking, instant CSV &amp; JSON
              migration, and real-time analytics in Indian Rupees (
              <span className="font-semibold text-[#000000]">₹</span>)—built
              with Swiss-grid precision.
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-4">
              <LandingGoogleCta />
              <Link
                href="/login"
                className="text-xs font-bold text-[#000000] underline underline-offset-4 hover:text-[#737373] transition-colors"
              >
                Or open sign-in page
              </Link>
            </div>
          </div>

          {/* Right Column: Logo-Inspired Stacked Visual Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-[32px] border-[1.5px] border-[#000000] bg-[#FFFFFF] p-3 space-y-2.5">
              {/* Cream Top Header Strip */}
              <div className="rounded-[22px] bg-[#FDE6A5] border-[1.5px] border-[#000000] px-5 py-4 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#000000]">
                    Dec 2026
                  </p>
                  <p className="text-xs font-semibold text-[#000000]/80 mt-0.5">
                    Monthly Wallet Snapshot
                  </p>
                </div>
                <span className="rounded-full bg-[#000000] text-[#FFFFFF] px-2.5 py-1 text-[10px] font-bold tabular-nums">
                  42% USED
                </span>
              </div>

              {/* Purple Middle Balance Card */}
              <div className="rounded-[22px] bg-[#9B78FB] border-[1.5px] border-[#000000] px-5 py-6">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#000000]/80">
                  Remaining Balance
                </span>
                <p className="mt-1.5 text-4xl font-extrabold tracking-tight text-[#000000] tabular-nums">
                  ₹14,463
                </p>
                <div className="mt-4 h-2 w-full rounded-full bg-[#FFFFFF] border border-[#000000] overflow-hidden">
                  <div className="h-full w-[42%] bg-[#000000]" />
                </div>
              </div>

              {/* Black Bottom Expense Summary Card */}
              <div className="rounded-[22px] bg-[#000000] text-[#FFFFFF] px-5 py-5 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#A3A3A3]">
                    Total Spent
                  </span>
                  <p className="mt-1 text-2xl font-extrabold tracking-tight tabular-nums">
                    ₹10,537
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#FDE6A5]">
                    Income
                  </span>
                  <p className="mt-1 text-lg font-bold text-[#FDE6A5] tabular-nums">
                    +₹25,000
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Column Feature Bento Grid */}
        <section
          aria-label="Core features"
          className="mt-14 sm:mt-20 grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch"
        >
          {/* Card 1: Cream Surface */}
          <article className="rounded-[28px] bg-[#FDE6A5] border-[1.5px] border-[#000000] p-6 flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center rounded-full bg-[#FFFFFF] border border-[#000000] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#000000]">
                01 / Architecture
              </span>
              <h2 className="mt-4 text-xl font-extrabold tracking-tight text-[#000000]">
                Monthly Isolation
              </h2>
              <p className="mt-2 text-sm text-[#000000]/80 leading-relaxed">
                Switch seamlessly between months (
                <span className="font-semibold">&lt; Dec 2026 &gt;</span>) with
                isolated budgets, ledgers, and zero cross-month data overlap.
              </p>
            </div>
            <div className="mt-6 pt-3 border-t border-[#000000]/20 text-xs font-bold text-[#000000] tabular-nums">
              YYYY-MM Firestore Sharding
            </div>
          </article>

          {/* Card 2: Purple Surface */}
          <article className="rounded-[28px] bg-[#9B78FB] border-[1.5px] border-[#000000] p-6 flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center rounded-full bg-[#FFFFFF] border border-[#000000] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#000000]">
                02 / Tactile UX
              </span>
              <h2 className="mt-4 text-xl font-extrabold tracking-tight text-[#000000]">
                Instant Sensory Feedback
              </h2>
              <p className="mt-2 text-sm text-[#000000]/85 leading-relaxed">
                Every entry triggers a full-screen motion confirmation,
                synthesized Web Audio chimes, and mobile haptic vibration.
              </p>
            </div>
            <div className="mt-6 pt-3 border-t border-[#000000]/20 text-xs font-bold text-[#000000]">
              Motion • Audio • Haptics
            </div>
          </article>

          {/* Card 3: Black Surface */}
          <article className="rounded-[28px] bg-[#000000] text-[#FFFFFF] border-[1.5px] border-[#000000] p-6 flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center rounded-full bg-[#FDE6A5] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#000000]">
                03 / Portability
              </span>
              <h2 className="mt-4 text-xl font-extrabold tracking-tight text-[#FFFFFF]">
                1-Click CSV &amp; JSON Sync
              </h2>
              <p className="mt-2 text-sm text-[#D4D4D4] leading-relaxed">
                Migrate from any legacy expense app in 30 seconds with
                duplicate-safe batch imports and full JSON/CSV backups.
              </p>
            </div>
            <div className="mt-6 pt-3 border-t border-[#FFFFFF]/20 text-xs font-bold text-[#FDE6A5]">
              AI Schema Converter Included
            </div>
          </article>
        </section>
      </main>

      {/* Semantic Footer */}
      <footer className="border-t border-[#000000] bg-[#FFFFFF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <p className="font-semibold text-[#000000]">
            © {new Date().getFullYear()} RAZANCE Tracker. Every rupee accounted
            for.
          </p>
          <a
            href="https://raizian.in"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#000000] hover:underline underline-offset-4"
          >
            Powered by Raizian.in
          </a>
        </div>
      </footer>
    </div>
  );
}
