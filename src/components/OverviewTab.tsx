"use client";

import React, { useMemo } from "react";
import { ArrowDownLeft, ArrowUpRight, Plus, Minus } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { CategoryIcon } from "@/components/CategoryIcon";
import { PAYMENT_MODES } from "@/lib/constants";
import {
  formatINR,
  formatMonthFull,
  formatShortDate,
  getDaysInMonth,
} from "@/lib/format";
import type {
  MonthSummary,
  PaymentMode,
  Transaction,
  TransactionType,
} from "@/types/finance";

interface OverviewTabProps {
  monthKey: string;
  userName?: string;
  transactions: Transaction[];
  summary: MonthSummary;
  loading: boolean;
  onViewAll: () => void;
  onOpenQuickAdd: (initialType?: TransactionType) => void;
  onEditTransaction: (tx: Transaction) => void;
}

export function OverviewTab({
  monthKey,
  userName,
  transactions,
  summary,
  loading,
  onViewAll,
  onOpenQuickAdd,
  onEditTransaction,
}: OverviewTabProps) {
  const { totalExpense, totalIncome, budgetLimit } = summary;
  const netBalance = totalIncome - totalExpense;
  const budgetRatio = budgetLimit > 0 ? totalExpense / budgetLimit : 0;
  const budgetPct = Math.round(budgetRatio * 100);
  const progressWidth = Math.min(100, Math.max(0, budgetPct));
  const isOverBudget = totalExpense > budgetLimit && budgetLimit > 0;
  const firstName = (userName || "there").split(" ")[0];

  const paymentSplit = useMemo(() => {
    const totals: Record<PaymentMode, number> = { UPI: 0, Cash: 0, Card: 0 };
    for (const tx of transactions) {
      if (tx.type === "expense") {
        totals[tx.paymentMode] = (totals[tx.paymentMode] || 0) + tx.amount;
      }
    }
    const sum = totals.UPI + totals.Cash + totals.Card;
    return PAYMENT_MODES.map((mode) => ({
      mode,
      amount: totals[mode],
      pct: sum > 0 ? Math.round((totals[mode] / sum) * 100) : 0,
    }));
  }, [transactions]);

  // Mini cumulative income/cashflow sparkline for the bento widget
  const sparklineData = useMemo(() => {
    const daysCount = getDaysInMonth(monthKey);
    const buckets = 8;
    const step = Math.max(1, Math.ceil(daysCount / buckets));
    const arr: { idx: number; val: number }[] = [];

    for (let i = 0; i < buckets; i++) {
      const maxDay = Math.min(daysCount, (i + 1) * step);
      let cumulative = 0;
      for (const tx of transactions) {
        if (tx.type === "income" && tx.date.getDate() <= maxDay) {
          cumulative += tx.amount;
        }
      }
      arr.push({ idx: i, val: cumulative });
    }
    return arr;
  }, [monthKey, transactions]);

  const recentTransactions = useMemo(
    () => transactions.slice(0, 5),
    [transactions]
  );

  if (loading) {
    return (
      <div className="space-y-3 animate-pulse">
        <div className="h-56 rounded-[30px] bg-white border border-[#E5E5E5]" />
        <div className="grid grid-cols-2 gap-3">
          <div className="h-44 rounded-[26px] bg-white border border-[#E5E5E5]" />
          <div className="h-44 rounded-[26px] bg-white border border-[#E5E5E5]" />
        </div>
        <div className="h-64 rounded-[28px] bg-white border border-[#E5E5E5]" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Apple Bento Hero Card + Integrated Dark Action Dock */}
      <section
        aria-label="Monthly summary"
        className="bg-white border border-[#E5E5E5] rounded-[30px] p-2 shadow-[0_2px_12px_rgba(10,10,10,0.03)]"
      >
        <div className="rounded-[24px] bg-[#F4F4F5]/75 px-5 pt-5 pb-6 text-center">
          <div className="flex items-center justify-between text-left mb-3">
            <div>
              <p className="text-xs font-medium text-[#737373]">
                Hi <span className="font-semibold text-[#0A0A0A]">{firstName}</span>,
              </p>
              <p className="text-[11px] text-[#737373]">
                {formatMonthFull(monthKey)}
              </p>
            </div>
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold tabular-nums ${
                isOverBudget
                  ? "bg-[#DC2626]/10 text-[#DC2626]"
                  : "bg-[#16A34A]/10 text-[#16A34A]"
              }`}
            >
              {isOverBudget ? `${budgetPct}% • Over` : `${budgetPct}% of limit`}
            </span>
          </div>

          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#737373]">
            Total Spent
          </span>
          <p className="mt-1 text-4xl sm:text-5xl font-extrabold tracking-tight text-[#0A0A0A] tabular-nums">
            {formatINR(totalExpense)}
          </p>

          {/* Sleek Apple-style rounded progress bar */}
          <div className="mt-4 max-w-xs mx-auto">
            <div className="h-2 w-full rounded-full bg-white border border-[#E5E5E5]/70 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isOverBudget ? "bg-[#DC2626]" : "bg-[#0A0A0A]"
                }`}
                style={{ width: `${progressWidth}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-[#737373] tabular-nums">
              {formatINR(Math.max(0, budgetLimit - totalExpense))} remaining of{" "}
              {formatINR(budgetLimit)}
            </p>
          </div>
        </div>

        {/* Obsidian Black Quick-Action Bar (Inspired by reference) */}
        <div className="mt-2 rounded-[22px] bg-[#0A0A0A] p-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
          <button
            type="button"
            onClick={() => onOpenQuickAdd("expense")}
            className="min-h-[44px] rounded-[16px] bg-white/10 hover:bg-white/15 active:scale-[0.98] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5 text-[#DC2626]" />
            <span>Expense</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenQuickAdd("expense")}
            aria-label="Quick add entry"
            className="w-12 h-11 rounded-[16px] bg-white text-[#0A0A0A] flex items-center justify-center hover:bg-[#F4F4F5] active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-5 h-5" strokeWidth={2.25} />
          </button>

          <button
            type="button"
            onClick={() => onOpenQuickAdd("income")}
            className="min-h-[44px] rounded-[16px] bg-white/10 hover:bg-white/15 active:scale-[0.98] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <ArrowDownLeft className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>Income</span>
          </button>
        </div>
      </section>

      {/* 2-Column Apple Bento Grid: Payment Mode 2x2 Widget + Income Sparkline Widget */}
      <section
        aria-label="Payment split and income"
        className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch"
      >
        {/* Left Bento Widget: 2x2 Payment Split + Net Balance */}
        <div className="bg-white border border-[#E5E5E5] rounded-[26px] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold tracking-tight text-[#0A0A0A]">
              Spend Split
            </h2>
            <span className="text-[11px] font-medium text-[#737373]">
              By mode
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 flex-1">
            {paymentSplit.map((item) => (
              <div
                key={item.mode}
                className="rounded-[18px] bg-[#F4F4F5]/80 border border-[#E5E5E5]/60 p-3 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[#0A0A0A]">
                    {item.mode}
                  </span>
                  <span className="text-[#737373] tabular-nums">
                    {item.pct}%
                  </span>
                </div>
                <p className="mt-2 text-sm font-bold text-[#0A0A0A] tabular-nums truncate">
                  {formatINR(item.amount)}
                </p>
              </div>
            ))}

            {/* 4th cell: Net Balance */}
            <div className="rounded-[18px] bg-[#0A0A0A] text-white p-3 flex flex-col justify-between">
              <span className="text-[11px] font-medium text-[#A3A3A3]">
                Net Balance
              </span>
              <p
                className={`mt-2 text-sm font-bold tabular-nums truncate ${
                  netBalance < 0 ? "text-[#FCA5A5]" : "text-white"
                }`}
              >
                {formatINR(netBalance)}
              </p>
            </div>
          </div>
        </div>

        {/* Right Bento Widget: Your Income + Sparkline */}
        <div className="bg-white border border-[#E5E5E5] rounded-[26px] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold tracking-tight text-[#0A0A0A]">
                Your Income
              </h2>
              <p className="text-[11px] text-[#737373]">This month</p>
            </div>
            <span className="inline-flex items-center rounded-full bg-[#16A34A]/10 text-[#16A34A] px-2.5 py-0.5 text-[11px] font-bold">
              + Inflow
            </span>
          </div>

          <div className="h-20 w-full my-2 min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={sparklineData}
                margin={{ top: 6, right: 2, left: 2, bottom: 2 }}
              >
                <defs>
                  <linearGradient id="incomeSpark" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#16A34A" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#16A34A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="val"
                  stroke="#16A34A"
                  strokeWidth={2}
                  fill="url(#incomeSpark)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-[#F4F4F5]">
            <p className="text-xl font-extrabold tracking-tight text-[#0A0A0A] tabular-nums">
              {formatINR(totalIncome, { showSign: true, type: "income" })}
            </p>
            <span className="text-[11px] text-[#737373] tabular-nums">
              {transactions.filter((t) => t.type === "income").length} entries
            </span>
          </div>
        </div>
      </section>

      {/* Recent Activity Bento Card */}
      <section
        aria-label="Recent activity"
        className="bg-white border border-[#E5E5E5] rounded-[28px] p-4 sm:p-5"
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold tracking-tight text-[#0A0A0A]">
            Recent Activity
          </h2>
          {transactions.length > 0 && (
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F5] px-3 py-1 text-[11px] font-semibold text-[#0A0A0A] hover:bg-[#E5E5E5] transition-colors cursor-pointer"
            >
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {recentTransactions.length === 0 ? (
          <div className="py-10 px-4 text-center border border-dashed border-[#E5E5E5] rounded-[20px] bg-[#FAFAFA]">
            <p className="text-sm text-[#737373]">
              No entries recorded for {formatMonthFull(monthKey)}. Tap{" "}
              <span className="font-semibold text-[#0A0A0A]">+</span> to log
              your first transaction.
            </p>
            <button
              type="button"
              onClick={() => onOpenQuickAdd("expense")}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0A] text-white text-xs font-semibold px-5 py-2.5 hover:bg-[#262626] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Log Entry</span>
            </button>
          </div>
        ) : (
          <ul className="space-y-2">
            {recentTransactions.map((tx) => (
              <li key={tx.id}>
                <button
                  type="button"
                  onClick={() => onEditTransaction(tx)}
                  className="w-full p-3 flex items-center justify-between gap-3 text-left bg-[#FAFAFA] hover:bg-[#F4F4F5] border border-[#E5E5E5]/70 rounded-[20px] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-white border border-[#E5E5E5] flex items-center justify-center text-[#0A0A0A] shrink-0">
                      <CategoryIcon category={tx.category} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0A0A0A] truncate">
                        {tx.note || tx.category}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-[#737373]">
                        <span>{tx.category}</span>
                        <span>•</span>
                        <span className="font-medium text-[#0A0A0A]">
                          {tx.paymentMode}
                        </span>
                        <span>•</span>
                        <span className="tabular-nums">
                          {formatShortDate(tx.date)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`text-sm font-bold tabular-nums shrink-0 ${
                      tx.type === "income"
                        ? "text-[#16A34A]"
                        : "text-[#0A0A0A]"
                    }`}
                  >
                    {formatINR(tx.amount, { showSign: true, type: tx.type })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
