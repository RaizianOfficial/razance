"use client";

import React, { useMemo, useState } from "react";
import { Check, Download, Pencil, X } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { EXPENSE_CATEGORIES } from "@/lib/constants";
import { exportTransactionsToCsv } from "@/lib/exportCsv";
import {
  formatINR,
  formatMonthFull,
  getDaysInMonth,
  getMonthKey,
  parseMonthKey,
} from "@/lib/format";
import type { MonthSummary, Transaction } from "@/types/finance";

interface BudgetsTabProps {
  monthKey: string;
  transactions: Transaction[];
  summary: MonthSummary;
  customExpenseCategories?: string[];
  loading: boolean;
  onSaveBudget: (amount: number) => Promise<void>;
  onSaveCategoryBudget: (category: string, limit: number) => Promise<void>;
}

const BUDGET_PRESETS = [10000, 20000, 30000, 50000, 75000];

export function BudgetsTab({
  monthKey,
  transactions,
  summary,
  customExpenseCategories = [],
  loading,
  onSaveBudget,
  onSaveCategoryBudget,
}: BudgetsTabProps) {
  const [budgetDraft, setBudgetDraft] = useState(String(summary.budgetLimit));
  const [savingMain, setSavingMain] = useState(false);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [catLimitDraft, setCatLimitDraft] = useState("");

  const categorySpendMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.type === "expense") {
        map.set(tx.category, (map.get(tx.category) || 0) + tx.amount);
      }
    }
    return map;
  }, [transactions]);

  const paceMetrics = useMemo(() => {
    const daysInMonth = getDaysInMonth(monthKey);
    const now = new Date();
    const currentKey = getMonthKey(now);
    const { year, monthIndex } = parseMonthKey(monthKey);

    let elapsedDays = daysInMonth;
    let remainingDays = 0;

    if (monthKey === currentKey) {
      elapsedDays = Math.max(1, now.getDate());
      remainingDays = Math.max(1, daysInMonth - now.getDate() + 1);
    } else if (
      year > now.getFullYear() ||
      (year === now.getFullYear() && monthIndex > now.getMonth())
    ) {
      elapsedDays = 1;
      remainingDays = daysInMonth;
    }

    const remainingBudget = Math.max(
      0,
      summary.budgetLimit - summary.totalExpense
    );
    const safeDailySpend =
      remainingDays > 0 ? remainingBudget / remainingDays : 0;
    const avgDailySpend = summary.totalExpense / elapsedDays;
    const projectedSpend = avgDailySpend * daysInMonth;

    return {
      safeDailySpend,
      avgDailySpend,
      projectedSpend,
      remainingDays,
      isCurrentMonth: monthKey === currentKey,
    };
  }, [monthKey, summary.budgetLimit, summary.totalExpense]);

  const handleMainBudgetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(budgetDraft.replace(/[^0-9.]/g, ""));
    if (!Number.isFinite(num) || num <= 0) return;
    setSavingMain(true);
    try {
      await onSaveBudget(num);
    } finally {
      setSavingMain(false);
    }
  };

  const handleCategoryLimitSave = async (cat: string) => {
    const num = Number(catLimitDraft.replace(/[^0-9.]/g, ""));
    await onSaveCategoryBudget(cat, Number.isFinite(num) ? num : 0);
    setEditingCategory(null);
    setCatLimitDraft("");
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="grid grid-cols-2 gap-3">
          <div className="h-24 rounded-2xl bg-white border border-[#E5E5E5]" />
          <div className="h-24 rounded-2xl bg-white border border-[#E5E5E5]" />
        </div>
        <div className="h-44 rounded-2xl bg-white border border-[#E5E5E5]" />
        <div className="h-72 rounded-2xl bg-white border border-[#E5E5E5]" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Pace & Safe-to-Spend KPIs */}
      <section aria-label="Spending pace" className="grid grid-cols-2 gap-3 items-stretch">
        <div className="bg-white border border-[#E5E5E5] rounded-[26px] p-5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#737373]">
            Safe Daily Spend
          </span>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#0A0A0A] tabular-nums">
            {formatINR(Math.round(paceMetrics.safeDailySpend))}
          </p>
          <p className="mt-1 text-[11px] text-[#737373] tabular-nums">
            {paceMetrics.remainingDays > 0
              ? `${paceMetrics.remainingDays} days left`
              : "Month closed"}
          </p>
        </div>

        <div className="bg-[#0A0A0A] text-white rounded-[26px] p-5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A3A3A3]">
            Projected Month-End
          </span>
          <p
            className={`mt-2 text-2xl font-extrabold tracking-tight tabular-nums ${
              paceMetrics.projectedSpend > summary.budgetLimit
                ? "text-[#FCA5A5]"
                : "text-white"
            }`}
          >
            {formatINR(Math.round(paceMetrics.projectedSpend))}
          </p>
          <p className="mt-1 text-[11px] text-[#A3A3A3] tabular-nums">
            Avg {formatINR(Math.round(paceMetrics.avgDailySpend))}/day
          </p>
        </div>
      </section>

      {/* Monthly Budget Limit Editor */}
      <section className="bg-white border border-[#E5E5E5] rounded-[28px] p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#737373]">
              Monthly Budget Limit
            </h2>
            <p className="text-xs text-[#A3A3A3] mt-0.5">
              {formatMonthFull(monthKey)}
            </p>
          </div>
          <span className="text-sm font-bold text-[#0A0A0A] tabular-nums">
            {formatINR(summary.budgetLimit)}
          </span>
        </div>

        <form onSubmit={handleMainBudgetSubmit} className="flex gap-2">
          <input
            type="text"
            inputMode="numeric"
            aria-label="Monthly budget amount"
            value={budgetDraft}
            onChange={(e) => setBudgetDraft(e.target.value)}
            className="w-full min-h-[42px] rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 text-sm font-semibold text-[#0A0A0A] tabular-nums focus:outline-none focus:border-[#0A0A0A]"
            placeholder={String(summary.budgetLimit)}
          />
          <button
            type="submit"
            disabled={savingMain}
            className="min-h-[42px] px-4 rounded-xl bg-[#0A0A0A] text-white text-xs font-semibold hover:bg-[#262626] transition-colors shrink-0 cursor-pointer disabled:opacity-60"
          >
            {savingMain ? "Saving..." : "Update"}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {BUDGET_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setBudgetDraft(String(preset));
                onSaveBudget(preset);
              }}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border tabular-nums transition-colors cursor-pointer ${
                summary.budgetLimit === preset
                  ? "bg-[#0A0A0A] text-white border-[#0A0A0A]"
                  : "bg-[#FAFAFA] text-[#737373] border-[#E5E5E5] hover:text-[#0A0A0A]"
              }`}
            >
              {formatINR(preset)}
            </button>
          ))}
        </div>
      </section>

      {/* Category Spending Caps */}
      <section className="bg-white border border-[#E5E5E5] rounded-[28px] p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#737373]">
            Category Limits
          </h2>
          <span className="text-[11px] text-[#737373]">Optional caps</span>
        </div>

        <ul className="divide-y divide-[#F4F4F5]">
          {[...EXPENSE_CATEGORIES, ...customExpenseCategories].map((cat) => {
            const spent = categorySpendMap.get(cat) || 0;
            const cap = summary.categoryBudgets?.[cat] || 0;
            const pct = cap > 0 ? Math.min(100, Math.round((spent / cap) * 100)) : 0;
            const overCap = cap > 0 && spent > cap;
            const isEditing = editingCategory === cat;

            return (
              <li key={cat} className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#F4F4F5] border border-[#E5E5E5] flex items-center justify-center text-[#0A0A0A] shrink-0">
                      <CategoryIcon category={cat} className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0A0A0A] truncate">
                        {cat}
                      </p>
                      <p className="text-[11px] text-[#737373] tabular-nums">
                        {formatINR(spent)} spent
                        {cap > 0 ? ` of ${formatINR(cap)}` : ""}
                      </p>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label={`Set limit for ${cat}`}
                        value={catLimitDraft}
                        onChange={(e) => setCatLimitDraft(e.target.value)}
                        placeholder="Limit ₹"
                        className="w-24 h-8 rounded-lg border border-[#0A0A0A] bg-[#FAFAFA] px-2 text-xs font-semibold text-[#0A0A0A] tabular-nums focus:outline-none"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => handleCategoryLimitSave(cat)}
                        aria-label="Save category limit"
                        className="w-8 h-8 rounded-lg bg-[#0A0A0A] text-white flex items-center justify-center cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCategory(null)}
                        aria-label="Cancel"
                        className="w-8 h-8 rounded-lg border border-[#E5E5E5] text-[#737373] flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCategory(cat);
                        setCatLimitDraft(cap > 0 ? String(cap) : "");
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] px-2.5 py-1.5 text-[11px] font-semibold text-[#0A0A0A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3 h-3 text-[#737373]" />
                      <span>{cap > 0 ? "Edit" : "Set Cap"}</span>
                    </button>
                  )}
                </div>

                {cap > 0 && (
                  <div className="mt-2 h-1.5 w-full rounded-full bg-[#F4F4F5] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        overCap ? "bg-[#DC2626]" : "bg-[#0A0A0A]"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Data Export */}
      <section className="bg-white border border-[#E5E5E5] rounded-[28px] p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#737373]">
            Export Statement
          </h2>
          <p className="text-xs text-[#737373] mt-0.5">
            Download {formatMonthFull(monthKey)} entries as CSV
          </p>
        </div>
        <button
          type="button"
          disabled={transactions.length === 0}
          onClick={() => exportTransactionsToCsv(monthKey, transactions)}
          className="min-h-[40px] px-4 rounded-[14px] bg-[#9B78FB] text-[#000000] border-[1.5px] border-[#000000] text-xs font-bold inline-flex items-center gap-2 hover:bg-[#8B64F7] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </section>
    </div>
  );
}
