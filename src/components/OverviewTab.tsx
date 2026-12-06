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
  const isHighUsage = budgetPct > 90;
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
          <div className="h-28 rounded-[26px] bg-[#FDE6A5]/60 border border-[#E5E5E5]" />
          <div className="h-28 rounded-[26px] bg-[#9B78FB]/40 border border-[#E5E5E5]" />
        </div>
        <div className="h-64 rounded-[28px] bg-white border border-[#E5E5E5]" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Hero Overview Bento Card: Total Spent + Integrated Black Action Dock */}
      <section
        aria-label="Monthly summary"
        className="bg-[#FFFFFF] border-[1.5px] border-[#000000] rounded-[30px] p-2.5"
      >
        <div className="rounded-[22px] bg-[#FAFAFA] border border-[#E5E5E5] px-5 pt-5 pb-6 text-center">
          <div className="flex items-center justify-between text-left mb-3">
            <div>
              <p className="text-xs font-medium text-[#737373]">
                Hi <span className="font-bold text-[#000000]">{firstName}</span>,
              </p>
              <p className="text-[11px] text-[#737373]">
                {formatMonthFull(monthKey)}
              </p>
            </div>
            <span
              className={`inline-flex items-center rounded-full border border-[#000000] px-3 py-1 text-[11px] font-bold tabular-nums ${
                isHighUsage
                  ? "bg-[#000000] text-[#FFFFFF]"
                  : "bg-[#FDE6A5] text-[#000000]"
              }`}
            >
              {budgetPct}% of limit
            </span>
          </div>

          <span className="text-[11px] font-bold uppercase tracking-widest text-[#737373]">
            Total Spent
          </span>
          <p className="mt-1 text-4xl sm:text-5xl font-extrabold tracking-tight text-[#000000] tabular-nums">
            {formatINR(totalExpense)}
          </p>

          {/* Purple Budget Progress Bar (turns Black when >90% used) */}
          <div className="mt-4 max-w-xs mx-auto">
            <div className="h-2.5 w-full rounded-full bg-[#FFFFFF] border border-[#000000] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isHighUsage ? "bg-[#000000]" : "bg-[#9B78FB]"
                }`}
                style={{ width: `${progressWidth}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] font-medium text-[#737373] tabular-nums">
              {formatINR(totalExpense)} of {formatINR(budgetLimit)} limit
            </p>
          </div>
        </div>

        {/* Obsidian Black Quick-Action Bar */}
        <div className="mt-2 rounded-[22px] bg-[#000000] p-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
          <button
            type="button"
            onClick={() => onOpenQuickAdd("expense")}
            className="min-h-[44px] rounded-[16px] bg-white/10 hover:bg-white/15 active:scale-[0.98] text-[#FFFFFF] text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5 text-[#FDE6A5]" />
            <span>Expense</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenQuickAdd("expense")}
            aria-label="Quick add entry"
            className="w-12 h-11 rounded-[16px] bg-[#9B78FB] text-[#000000] flex items-center justify-center hover:bg-[#8B64F7] active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-5 h-5" strokeWidth={2.5} />
          </button>

          <button
            type="button"
            onClick={() => onOpenQuickAdd("income")}
            className="min-h-[44px] rounded-[16px] bg-white/10 hover:bg-white/15 active:scale-[0.98] text-[#FFFFFF] text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <ArrowDownLeft className="w-3.5 h-3.5 text-[#9B78FB]" />
            <span>Income</span>
          </button>
        </div>
      </section>

      {/* Two Sub-Cards: Total Income (Cream) + Remaining Balance (Purple) */}
      <section
        aria-label="Income and balance"
        className="grid grid-cols-2 gap-3 items-stretch"
      >
        <div className="rounded-[26px] bg-[#FDE6A5] border-[1.5px] border-[#000000] p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#000000]">
              Total Income
            </span>
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#000000] text-[#FDE6A5] text-xs font-bold">
              +
            </span>
          </div>
          <p className="mt-3 text-xl sm:text-2xl font-extrabold tracking-tight text-[#000000] tabular-nums">
            {formatINR(totalIncome, { showSign: true, type: "income" })}
          </p>
        </div>

        <div className="rounded-[26px] bg-[#9B78FB] border-[1.5px] border-[#000000] p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#000000]">
              Remaining Balance
            </span>
            <span className="text-[10px] font-bold text-[#000000]/75 uppercase">
              Net
            </span>
          </div>
          <p className="mt-3 text-xl sm:text-2xl font-extrabold tracking-tight text-[#000000] tabular-nums">
            {formatINR(netBalance)}
          </p>
        </div>
      </section>

      {/* 2-Column Bento Widgets: Spend Split + Cashflow Sparkline */}
      <section
        aria-label="Payment split and income trend"
        className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch"
      >
        {/* Spend Split */}
        <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-[26px] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold tracking-tight text-[#000000]">
              Spend Split
            </h2>
            <span className="text-[11px] font-medium text-[#737373]">
              By mode
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {paymentSplit.map((item) => (
              <div
                key={item.mode}
                className="rounded-[18px] bg-[#FAFAFA] border border-[#E5E5E5] p-3 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-[#000000]">{item.mode}</span>
                  <span className="text-[#737373] tabular-nums">
                    {item.pct}%
                  </span>
                </div>
                <p className="mt-2 text-xs sm:text-sm font-extrabold text-[#000000] tabular-nums truncate">
                  {formatINR(item.amount)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Income Sparkline Widget */}
        <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-[26px] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold tracking-tight text-[#000000]">
                Inflow Pulse
              </h2>
              <p className="text-[11px] text-[#737373]">
                {transactions.filter((t) => t.type === "income").length} income
                entries
              </p>
            </div>
            <span className="inline-flex items-center rounded-full bg-[#FDE6A5] border border-[#000000] px-2.5 py-0.5 text-[10px] font-bold text-[#000000]">
              {formatMonthFull(monthKey)}
            </span>
          </div>

          <div className="h-16 w-full mt-2 min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={sparklineData}
                margin={{ top: 6, right: 2, left: 2, bottom: 2 }}
              >
                <Area
                  type="monotone"
                  dataKey="val"
                  stroke="#9B78FB"
                  strokeWidth={2.5}
                  fill="#9B78FB"
                  fillOpacity={0.18}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Recent Activity Bento Card */}
      <section
        aria-label="Recent activity"
        className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-[28px] p-4 sm:p-5"
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold tracking-tight text-[#000000]">
            Recent Activity
          </h2>
          {transactions.length > 0 && (
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-1 rounded-full bg-[#FDE6A5] border border-[#000000] px-3 py-1 text-[11px] font-bold text-[#000000] hover:bg-[#fbd97d] transition-colors cursor-pointer"
            >
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {recentTransactions.length === 0 ? (
          <div className="py-10 px-4 text-center border border-dashed border-[#000000]/30 rounded-[20px] bg-[#FAFAFA]">
            <p className="text-sm text-[#737373]">
              No entries recorded for {formatMonthFull(monthKey)}. Tap{" "}
              <span className="font-bold text-[#000000]">+</span> to log your
              first transaction.
            </p>
            <button
              type="button"
              onClick={() => onOpenQuickAdd("expense")}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#9B78FB] border-[1.5px] border-[#000000] text-[#000000] text-xs font-bold px-5 py-2.5 hover:bg-[#8B64F7] transition-colors cursor-pointer"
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
                  className="w-full p-3 flex items-center justify-between gap-3 text-left bg-[#FAFAFA] hover:bg-[#FDE6A5]/35 border border-[#E5E5E5] rounded-[20px] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-[#FFFFFF] border border-[#000000]/15 flex items-center justify-center text-[#000000] shrink-0">
                      <CategoryIcon category={tx.category} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#000000] truncate">
                        {tx.note || tx.category}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-[#737373]">
                        <span>{tx.category}</span>
                        <span>•</span>
                        <span className="font-bold text-[#000000]">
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
                    className={`text-sm font-extrabold tabular-nums shrink-0 ${
                      tx.type === "income"
                        ? "text-[#16A34A]"
                        : "text-[#000000]"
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
