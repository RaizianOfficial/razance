"use client";

import React, { useMemo } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { MONOCHROME_CHART_COLORS } from "@/lib/constants";
import { formatINR, formatMonthFull, getDaysInMonth } from "@/lib/format";
import type { MonthSummary, Transaction } from "@/types/finance";

interface AnalyticsTabProps {
  monthKey: string;
  transactions: Transaction[];
  summary: MonthSummary;
  loading: boolean;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{
    value?: number;
    name?: string;
    payload?: { day?: number; name?: string; value?: number; pct?: number };
  }>;
  label?: string | number;
}

function MonochromeTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const val = typeof item.value === "number" ? item.value : 0;

  return (
    <div className="bg-white border border-[#E5E5E5] rounded-2xl px-3.5 py-2 shadow-md text-xs">
      <p className="font-semibold text-[#737373]">
        {item.payload?.name || (label !== undefined ? `Day ${label}` : "")}
      </p>
      <p className="mt-0.5 font-bold text-[#0A0A0A] tabular-nums">
        {formatINR(val)}
        {typeof item.payload?.pct === "number" ? ` (${item.payload.pct}%)` : ""}
      </p>
    </div>
  );
}

export function AnalyticsTab({
  monthKey,
  transactions,
  summary,
  loading,
}: AnalyticsTabProps) {
  const dailyData = useMemo(() => {
    const daysCount = getDaysInMonth(monthKey);
    const map = new Map<number, number>();
    for (let d = 1; d <= daysCount; d++) {
      map.set(d, 0);
    }
    for (const tx of transactions) {
      if (tx.type === "expense") {
        const day = tx.date.getDate();
        map.set(day, (map.get(day) || 0) + tx.amount);
      }
    }
    return Array.from(map.entries()).map(([day, spend]) => ({
      day,
      spend,
    }));
  }, [monthKey, transactions]);

  const categoryData = useMemo(() => {
    const totals = new Map<string, number>();
    let totalExp = 0;
    for (const tx of transactions) {
      if (tx.type === "expense") {
        totals.set(tx.category, (totals.get(tx.category) || 0) + tx.amount);
        totalExp += tx.amount;
      }
    }
    return Array.from(totals.entries())
      .map(([name, value]) => ({
        name,
        value,
        pct: totalExp > 0 ? Math.round((value / totalExp) * 100) : 0,
      }))
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

  const comparisonTotal = Math.max(
    summary.totalIncome,
    summary.totalExpense,
    1
  );
  const incomePct = Math.round((summary.totalIncome / comparisonTotal) * 100);
  const expensePct = Math.round((summary.totalExpense / comparisonTotal) * 100);
  const budgetUsedPct =
    summary.budgetLimit > 0
      ? Math.round((summary.totalExpense / summary.budgetLimit) * 100)
      : 0;

  if (loading) {
    return (
      <div className="space-y-3 animate-pulse">
        <div className="h-64 rounded-[30px] bg-[#0A0A0A]/90" />
        <div className="h-64 rounded-[28px] bg-white border border-[#E5E5E5]" />
        <div className="h-64 rounded-[28px] bg-white border border-[#E5E5E5]" />
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="bg-white border border-[#E5E5E5] rounded-[28px] p-10 text-center">
        <p className="text-sm text-[#737373]">
          No entries recorded for {formatMonthFull(monthKey)}. Tap{" "}
          <span className="font-semibold text-[#0A0A0A]">+</span> to log your
          first transaction and unlock monthly analytics.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Dark Obsidian Hero Statistic Card (Inspired by reference) */}
      <section className="bg-[#0A0A0A] text-white rounded-[30px] p-5 sm:p-6 shadow-[0_6px_24px_rgba(10,10,10,0.14)]">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-[#A3A3A3]">
              Monthly Statistic
            </span>
            <p className="text-xs text-[#737373] mt-0.5">
              {formatMonthFull(monthKey)}
            </p>
          </div>
          <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-white tabular-nums">
            {budgetUsedPct}% of budget
          </span>
        </div>

        <p className="mt-3 text-4xl font-extrabold tracking-tight tabular-nums">
          {formatINR(summary.totalExpense)}
        </p>

        <div className="h-36 w-full mt-4 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={dailyData}
              margin={{ top: 8, right: 4, left: 4, bottom: 0 }}
            >
              <defs>
                <linearGradient id="darkPulseGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#16A34A" stopOpacity={0.38} />
                  <stop offset="100%" stopColor="#16A34A" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="day"
                tick={{ fill: "#737373", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <Tooltip content={<MonochromeTooltip />} />
              <Area
                type="monotone"
                dataKey="spend"
                stroke="#16A34A"
                strokeWidth={2}
                fill="url(#darkPulseGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Chart 1: Daily Spending Pulse (Bar Chart) */}
      <section className="bg-white border border-[#E5E5E5] rounded-[28px] p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-bold tracking-tight text-[#0A0A0A]">
            Daily Spending Pulse
          </h2>
          <span className="text-xs font-bold text-[#0A0A0A] tabular-nums">
            {formatINR(summary.totalExpense)}
          </span>
        </div>

        <div className="h-52 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={dailyData}
              margin={{ top: 8, right: 4, left: -16, bottom: 0 }}
            >
              <XAxis
                dataKey="day"
                tick={{ fill: "#737373", fontSize: 11 }}
                axisLine={{ stroke: "#E5E5E5" }}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fill: "#737373", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) =>
                  v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`
                }
              />
              <Tooltip
                cursor={{ fill: "#F4F4F5" }}
                content={<MonochromeTooltip />}
              />
              <Bar
                dataKey="spend"
                fill="#0A0A0A"
                radius={[6, 6, 0, 0]}
                maxBarSize={18}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Chart 2: Category Breakdown (Donut + Ranked List) */}
      <section className="bg-white border border-[#E5E5E5] rounded-[28px] p-5">
        <h2 className="text-xs font-bold tracking-tight text-[#0A0A0A] mb-4">
          Category Breakdown
        </h2>

        {categoryData.length === 0 ? (
          <p className="text-xs text-[#737373] py-6 text-center">
            No expenses recorded this month.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
            <div className="h-52 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={54}
                    outerRadius={84}
                    paddingAngle={2.5}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  >
                    {categoryData.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={
                          MONOCHROME_CHART_COLORS[
                            idx % MONOCHROME_CHART_COLORS.length
                          ]
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<MonochromeTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <ul className="space-y-2.5">
              {categoryData.map((item, idx) => (
                <li
                  key={item.name}
                  className="flex items-center justify-between gap-3 text-xs bg-[#FAFAFA] border border-[#E5E5E5]/60 rounded-[14px] px-3 py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor:
                          MONOCHROME_CHART_COLORS[
                            idx % MONOCHROME_CHART_COLORS.length
                          ],
                      }}
                    />
                    <span className="font-medium text-[#0A0A0A] truncate">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums shrink-0">
                    <span className="text-[#737373]">{item.pct}%</span>
                    <span className="font-bold text-[#0A0A0A]">
                      {formatINR(item.value)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Chart 3: Income vs Expense Comparison */}
      <section className="bg-white border border-[#E5E5E5] rounded-[28px] p-5">
        <h2 className="text-xs font-bold tracking-tight text-[#0A0A0A] mb-4">
          Income vs. Expense
        </h2>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-[#0A0A0A]">Income</span>
              <span className="font-bold text-[#16A34A] tabular-nums">
                {formatINR(summary.totalIncome)}
              </span>
            </div>
            <div className="h-3.5 w-full rounded-full bg-[#F4F4F5] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#404040] transition-all duration-300"
                style={{ width: `${incomePct}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-[#0A0A0A]">Expense</span>
              <span className="font-bold text-[#0A0A0A] tabular-nums">
                {formatINR(summary.totalExpense)}
              </span>
            </div>
            <div className="h-3.5 w-full rounded-full bg-[#F4F4F5] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0A0A0A] transition-all duration-300"
                style={{ width: `${expensePct}%` }}
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
