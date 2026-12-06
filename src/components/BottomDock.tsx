"use client";

import React from "react";
import { Home, BarChart2, Plus, List, Target } from "lucide-react";
import type { DashboardTab } from "@/types/finance";

interface BottomDockProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  onOpenQuickAdd: () => void;
}

export function BottomDock({
  activeTab,
  onSelectTab,
  onOpenQuickAdd,
}: BottomDockProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-4 inset-x-3 sm:inset-x-4 z-30 pointer-events-none"
    >
      <div className="max-w-md mx-auto pointer-events-auto bg-[#FFFFFF] border-[1.5px] border-[#000000] rounded-[28px] px-2 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.08)] grid grid-cols-5 items-center gap-1">
        {/* 1. Overview */}
        <button
          type="button"
          onClick={() => onSelectTab("overview")}
          aria-current={activeTab === "overview" ? "page" : undefined}
          className={`flex flex-col items-center justify-center min-h-[48px] rounded-[18px] px-1 py-1.5 transition-colors cursor-pointer ${
            activeTab === "overview"
              ? "text-[#000000] bg-[#FDE6A5] border border-[#000000]"
              : "text-[#737373] hover:text-[#000000]"
          }`}
        >
          <Home
            className="w-[18px] h-[18px]"
            strokeWidth={activeTab === "overview" ? 2.25 : 1.75}
          />
          <span className="text-[10px] font-bold mt-0.5 tracking-tight">
            Overview
          </span>
        </button>

        {/* 2. Analytics */}
        <button
          type="button"
          onClick={() => onSelectTab("analytics")}
          aria-current={activeTab === "analytics" ? "page" : undefined}
          className={`flex flex-col items-center justify-center min-h-[48px] rounded-[18px] px-1 py-1.5 transition-colors cursor-pointer ${
            activeTab === "analytics"
              ? "text-[#000000] bg-[#FDE6A5] border border-[#000000]"
              : "text-[#737373] hover:text-[#000000]"
          }`}
        >
          <BarChart2
            className="w-[18px] h-[18px]"
            strokeWidth={activeTab === "analytics" ? 2.25 : 1.75}
          />
          <span className="text-[10px] font-bold mt-0.5 tracking-tight">
            Analytics
          </span>
        </button>

        {/* 3. [ + ] Center Floating Action Button */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onOpenQuickAdd}
            aria-label="Add transaction"
            title="Add entry (N)"
            className="w-13 h-12 rounded-[18px] bg-[#000000] text-[#9B78FB] flex items-center justify-center hover:bg-[#171717] active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-6 h-6" strokeWidth={2.75} />
          </button>
        </div>

        {/* 4. Ledger */}
        <button
          type="button"
          onClick={() => onSelectTab("ledger")}
          aria-current={activeTab === "ledger" ? "page" : undefined}
          className={`flex flex-col items-center justify-center min-h-[48px] rounded-[18px] px-1 py-1.5 transition-colors cursor-pointer ${
            activeTab === "ledger"
              ? "text-[#000000] bg-[#FDE6A5] border border-[#000000]"
              : "text-[#737373] hover:text-[#000000]"
          }`}
        >
          <List
            className="w-[18px] h-[18px]"
            strokeWidth={activeTab === "ledger" ? 2.25 : 1.75}
          />
          <span className="text-[10px] font-bold mt-0.5 tracking-tight">
            Ledger
          </span>
        </button>

        {/* 5. Budgets */}
        <button
          type="button"
          onClick={() => onSelectTab("budgets")}
          aria-current={activeTab === "budgets" ? "page" : undefined}
          className={`flex flex-col items-center justify-center min-h-[48px] rounded-[18px] px-1 py-1.5 transition-colors cursor-pointer ${
            activeTab === "budgets"
              ? "text-[#000000] bg-[#FDE6A5] border border-[#000000]"
              : "text-[#737373] hover:text-[#000000]"
          }`}
        >
          <Target
            className="w-[18px] h-[18px]"
            strokeWidth={activeTab === "budgets" ? 2.25 : 1.75}
          />
          <span className="text-[10px] font-bold mt-0.5 tracking-tight">
            Budgets
          </span>
        </button>
      </div>
    </nav>
  );
}
