"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronLeft, ChevronRight, Database, LogOut, Check, Smartphone, Upload, Volume2, VolumeX } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { isSoundEnabled, setSoundEnabled } from "@/lib/soundEffects";
import {
  formatMonthShort,
  getMonthKey,
  parseMonthKey,
  shiftMonthKey,
} from "@/lib/format";
import type { UserProfile } from "@/types/finance";

interface TopHeaderProps {
  monthKey: string;
  onChangeMonth: (nextKey: string) => void;
  userProfile: UserProfile | null;
  currentMonthBudget: number;
  onSaveBudget: (amount: number) => Promise<void>;
  onOpenImportCsv?: () => void;
  onLogout: () => Promise<void>;
}

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function TopHeader({
  monthKey,
  onChangeMonth,
  userProfile,
  currentMonthBudget,
  onSaveBudget,
  onOpenImportCsv,
  onLogout,
}: TopHeaderProps) {
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [budgetInput, setBudgetInput] = useState(String(currentMonthBudget));
  const [savingBudget, setSavingBudget] = useState(false);
  const [budgetSaved, setBudgetSaved] = useState(false);
  const [soundOn, setSoundOn] = useState(true);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
  };
  const [installPrompt, setInstallPrompt] = useState<{
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: string }>;
  } | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(
        e as unknown as {
          prompt: () => Promise<void>;
          userChoice: Promise<{ outcome: string }>;
        }
      );
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const monthPickerRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const { year: activeYear, monthIndex: activeMonthIndex } =
    parseMonthKey(monthKey);
  const [pickerYear, setPickerYear] = useState(activeYear);

  // Close popovers on outside click or Escape
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      if (
        monthPickerRef.current &&
        !monthPickerRef.current.contains(e.target as Node)
      ) {
        setMonthPickerOpen(false);
      }
      if (
        profileRef.current &&
        !profileRef.current.contains(e.target as Node)
      ) {
        setProfileOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMonthPickerOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleBudgetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(budgetInput.replace(/[^0-9.]/g, ""));
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    setSavingBudget(true);
    try {
      await onSaveBudget(numeric);
      setBudgetSaved(true);
      setTimeout(() => setBudgetSaved(false), 1800);
    } finally {
      setSavingBudget(false);
    }
  };

  const initials = (userProfile?.name || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 bg-[#FAFAFA]/90 backdrop-blur-md border-b border-[#E5E5E5]">
      <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
        {/* Left: Brand Mark + RAZANCE + TRACKER pill */}
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandMark size={28} className="shrink-0" />
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-sm sm:text-base font-extrabold tracking-tight text-[#0A0A0A] truncate">
              RAZANCE
            </span>
            <span className="hidden xs:inline-flex sm:inline-flex items-center rounded-md border border-[#E5E5E5] bg-white px-1.5 py-0.5 text-[10px] font-semibold tracking-widest text-[#737373] uppercase">
              TRACKER
            </span>
          </div>
        </div>

        {/* Center: Interactive Month Switcher Pill */}
        <div className="relative" ref={monthPickerRef}>
          <div className="inline-flex items-center rounded-full bg-white border border-[#E5E5E5] p-0.5 shadow-[0_1px_2px_rgba(10,10,10,0.03)]">
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonthKey(monthKey, -1))}
              aria-label="Previous month"
              className="w-8 h-8 flex items-center justify-center rounded-full text-[#737373] hover:text-[#0A0A0A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setPickerYear(activeYear);
                setMonthPickerOpen((prev) => !prev);
              }}
              aria-expanded={monthPickerOpen}
              aria-haspopup="true"
              className="px-2.5 h-8 inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#0A0A0A] tabular-nums hover:bg-[#F4F4F5] rounded-full transition-colors cursor-pointer"
            >
              <span>{formatMonthShort(monthKey)}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#737373] transition-transform ${
                  monthPickerOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonthKey(monthKey, 1))}
              aria-label="Next month"
              className="w-8 h-8 flex items-center justify-center rounded-full text-[#737373] hover:text-[#0A0A0A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Month Quick-Picker Dropdown */}
          {monthPickerOpen && (
            <div className="absolute left-1/2 -translate-x-1/2 mt-2 w-64 bg-white border border-[#E5E5E5] rounded-2xl p-3 shadow-lg z-40">
              <div className="flex items-center justify-between mb-2.5 px-1">
                <button
                  type="button"
                  onClick={() => setPickerYear((y) => y - 1)}
                  aria-label="Previous year"
                  className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#F4F4F5] text-[#737373] hover:text-[#0A0A0A] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold tracking-wider text-[#0A0A0A] tabular-nums">
                  {pickerYear}
                </span>
                <button
                  type="button"
                  onClick={() => setPickerYear((y) => y + 1)}
                  aria-label="Next year"
                  className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#F4F4F5] text-[#737373] hover:text-[#0A0A0A] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {MONTH_NAMES.map((label, idx) => {
                  const candidate = `${pickerYear}-${String(idx + 1).padStart(
                    2,
                    "0"
                  )}`;
                  const isSelected =
                    pickerYear === activeYear && idx === activeMonthIndex;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => {
                        onChangeMonth(candidate);
                        setMonthPickerOpen(false);
                      }}
                      className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[#0A0A0A] text-white"
                          : "text-[#0A0A0A] hover:bg-[#F4F4F5]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => {
                  onChangeMonth(getMonthKey(new Date()));
                  setMonthPickerOpen(false);
                }}
                className="mt-2.5 w-full py-1.5 rounded-lg border border-[#E5E5E5] text-xs font-medium text-[#737373] hover:text-[#0A0A0A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
              >
                Jump to Current Month
              </button>
            </div>
          )}
        </div>

        {/* Right: Google Profile Avatar & Popover */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setBudgetInput(String(currentMonthBudget));
              setSoundOn(isSoundEnabled());
              setProfileOpen((prev) => !prev);
            }}
            aria-label="Open profile and budget settings"
            aria-expanded={profileOpen}
            className="w-9 h-9 rounded-full border border-[#E5E5E5] bg-white overflow-hidden flex items-center justify-center hover:border-[#0A0A0A] transition-colors cursor-pointer"
          >
            {userProfile?.photoURL ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={userProfile.photoURL}
                alt={userProfile.name}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="text-xs font-bold text-[#0A0A0A]">
                {initials}
              </span>
            )}
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white border border-[#E5E5E5] rounded-2xl p-4 shadow-lg z-40">
              <div className="flex items-center gap-3 pb-3 border-b border-[#F4F4F5]">
                <div className="w-10 h-10 rounded-full border border-[#E5E5E5] bg-[#F4F4F5] overflow-hidden flex items-center justify-center shrink-0">
                  {userProfile?.photoURL ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={userProfile.photoURL}
                      alt={userProfile.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="text-xs font-bold text-[#0A0A0A]">
                      {initials}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0A0A0A] truncate">
                    {userProfile?.name || "Account"}
                  </p>
                  <p className="text-xs text-[#737373] truncate">
                    {userProfile?.email}
                  </p>
                </div>
              </div>

              {/* Set Monthly Budget */}
              <form onSubmit={handleBudgetSubmit} className="py-3.5 border-b border-[#F4F4F5]">
                <label
                  htmlFor="monthly-budget-input"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-1.5"
                >
                  Set Monthly Budget (₹)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="monthly-budget-input"
                    name="budget"
                    type="text"
                    inputMode="numeric"
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 text-sm font-semibold text-[#0A0A0A] tabular-nums focus:outline-none focus:border-[#0A0A0A]"
                    placeholder="25000"
                  />
                  <button
                    type="submit"
                    disabled={savingBudget}
                    className="min-h-[40px] px-3.5 rounded-xl bg-[#0A0A0A] text-white text-xs font-semibold hover:bg-[#262626] transition-colors shrink-0 inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                  >
                    {budgetSaved ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Saved</span>
                      </>
                    ) : (
                      <span>Save</span>
                    )}
                  </button>
                </div>
              </form>

              {/* Manage Data, Quick Import CSV, Install PWA & Logout */}
              <div className="pt-3 flex flex-col gap-2">
                <Link
                  href="/dashboard/data"
                  onClick={() => setProfileOpen(false)}
                  className="w-full min-h-[42px] rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] text-[#0A0A0A] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#F4F4F5] transition-colors"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>Manage Data (Import / Export)</span>
                </Link>

                {onOpenImportCsv && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onOpenImportCsv();
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-[#E5E5E5] bg-white text-[#0A0A0A] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#F4F4F5] transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Quick Import CSV</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={toggleSound}
                  role="switch"
                  aria-checked={soundOn}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#E5E5E5] bg-white text-[#0A0A0A] text-xs font-semibold flex items-center justify-between hover:bg-[#F4F4F5] transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    {soundOn ? (
                      <Volume2 className="w-3.5 h-3.5" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 text-[#737373]" />
                    )}
                    <span>Sound Effects</span>
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      soundOn
                        ? "bg-[#0A0A0A] text-white"
                        : "bg-[#F4F4F5] text-[#737373]"
                    }`}
                  >
                    {soundOn ? "On" : "Off"}
                  </span>
                </button>

                {installPrompt && (
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="w-full min-h-[42px] rounded-xl bg-[#0A0A0A] text-white text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#262626] transition-colors cursor-pointer"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Install App</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onLogout}
                  className="w-full min-h-[42px] rounded-xl border border-[#DC2626]/20 bg-[#DC2626]/5 text-[#DC2626] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#DC2626] hover:text-white transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>

                <div className="text-center">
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
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
