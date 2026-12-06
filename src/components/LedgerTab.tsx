"use client";

import React, { useMemo, useState } from "react";
import { Download, Pencil, Search, Trash2, Upload } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { exportTransactionsToCsv } from "@/lib/exportCsv";
import {
  formatINR,
  formatMonthFull,
  formatRelativeDateHeading,
} from "@/lib/format";
import type { LedgerFilter, Transaction } from "@/types/finance";

interface LedgerTabProps {
  monthKey: string;
  transactions: Transaction[];
  loading: boolean;
  onEdit: (tx: Transaction) => void;
  onDelete: (txId: string) => Promise<void>;
  onOpenImportCsv: () => void;
}

const FILTER_OPTIONS: { id: LedgerFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "expense", label: "Expenses" },
  { id: "income", label: "Income" },
  { id: "UPI", label: "UPI" },
  { id: "Cash", label: "Cash" },
  { id: "Card", label: "Card" },
];

export function LedgerTab({
  monthKey,
  transactions,
  loading,
  onEdit,
  onDelete,
  onOpenImportCsv,
}: LedgerTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<LedgerFilter>("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filter === "expense" && tx.type !== "expense") return false;
      if (filter === "income" && tx.type !== "income") return false;
      if (
        (filter === "UPI" || filter === "Cash" || filter === "Card") &&
        tx.paymentMode !== filter
      ) {
        return false;
      }

      if (!q) return true;
      return (
        tx.note.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        tx.paymentMode.toLowerCase().includes(q)
      );
    });
  }, [transactions, filter, searchQuery]);

  const groupedByDate = useMemo(() => {
    const groups: { heading: string; items: Transaction[] }[] = [];
    const map = new Map<string, Transaction[]>();

    for (const tx of filteredTransactions) {
      const heading = formatRelativeDateHeading(tx.date);
      const list = map.get(heading);
      if (list) {
        list.push(tx);
      } else {
        const nextList = [tx];
        map.set(heading, nextList);
        groups.push({ heading, items: nextList });
      }
    }
    return groups;
  }, [filteredTransactions]);

  const handleDeleteClick = async (txId: string) => {
    if (confirmDeleteId !== txId) {
      setConfirmDeleteId(txId);
      setTimeout(() => {
        setConfirmDeleteId((prev) => (prev === txId ? null : prev));
      }, 3000);
      return;
    }
    setConfirmDeleteId(null);
    await onDelete(txId);
  };

  if (loading) {
    return (
      <div className="space-y-3 animate-pulse">
        <div className="h-24 rounded-2xl bg-white border border-[#E5E5E5]" />
        <div className="h-72 rounded-2xl bg-white border border-[#E5E5E5]" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Search & Filter Header */}
      <search className="bg-white border border-[#E5E5E5] rounded-[28px] p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#737373] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Search transactions by note or category"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by note or category..."
            className="w-full min-h-[42px] rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] pl-10 pr-3 text-sm text-[#0A0A0A] placeholder:text-[#A3A3A3] focus:outline-none focus:border-[#0A0A0A]"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`min-h-[32px] px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#0A0A0A] text-white border-[#0A0A0A]"
                      : "bg-[#FAFAFA] text-[#737373] border-[#E5E5E5] hover:text-[#0A0A0A]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenImportCsv}
              title="Import legacy CSV"
              className="min-h-[32px] px-2.5 py-1 rounded-full border border-[#E5E5E5] bg-[#FAFAFA] text-[11px] font-semibold text-[#0A0A0A] hover:bg-[#F4F4F5] inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Upload className="w-3 h-3" />
              <span>Import</span>
            </button>

            {transactions.length > 0 && (
              <button
                type="button"
                onClick={() => exportTransactionsToCsv(monthKey, filteredTransactions)}
                title="Export filtered entries to CSV"
                className="min-h-[32px] px-2.5 py-1 rounded-full border border-[#E5E5E5] bg-[#FAFAFA] text-[11px] font-semibold text-[#0A0A0A] hover:bg-[#F4F4F5] inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>CSV</span>
              </button>
            )}
          </div>
        </div>
      </search>

      {/* Grouped Statement */}
      {transactions.length === 0 ? (
        <div className="bg-white border border-[#E5E5E5] rounded-2xl p-10 text-center">
          <p className="text-sm text-[#737373]">
            No entries recorded for {formatMonthFull(monthKey)}. Tap{" "}
            <span className="font-semibold text-[#0A0A0A]">+</span> to log your
            first transaction.
          </p>
        </div>
      ) : groupedByDate.length === 0 ? (
        <div className="bg-white border border-[#E5E5E5] rounded-2xl p-10 text-center">
          <p className="text-sm text-[#737373]">
            No transactions match your current search or filter.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByDate.map((group) => (
            <section
              key={group.heading}
              className="bg-white border border-[#E5E5E5] rounded-[28px] p-4 sm:p-5"
            >
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-2">
                {group.heading}
              </h2>

              <ul className="divide-y divide-[#F4F4F5]">
                {group.items.map((tx) => {
                  const isConfirming = confirmDeleteId === tx.id;
                  return (
                    <li
                      key={tx.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#F4F4F5] border border-[#E5E5E5] flex items-center justify-center text-[#0A0A0A] shrink-0">
                          <CategoryIcon category={tx.category} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0A0A0A] truncate">
                            {tx.note || tx.category}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[#737373]">
                            <span>{tx.category}</span>
                            <span>•</span>
                            <span className="inline-flex items-center rounded border border-[#E5E5E5] bg-[#FAFAFA] px-1.5 py-px text-[10px] font-medium text-[#0A0A0A]">
                              {tx.paymentMode}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-sm font-bold tabular-nums ${
                            tx.type === "income"
                              ? "text-[#16A34A]"
                              : "text-[#0A0A0A]"
                          }`}
                        >
                          {formatINR(tx.amount, {
                            showSign: true,
                            type: tx.type,
                          })}
                        </span>

                        <button
                          type="button"
                          onClick={() => onEdit(tx)}
                          aria-label="Edit entry"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#737373] hover:text-[#0A0A0A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteClick(tx.id)}
                          aria-label={
                            isConfirming ? "Confirm delete entry" : "Delete entry"
                          }
                          className={`h-8 px-2 rounded-lg flex items-center justify-center text-xs font-semibold transition-colors cursor-pointer ${
                            isConfirming
                              ? "bg-[#DC2626] text-white"
                              : "text-[#737373] hover:text-[#DC2626] hover:bg-[#DC2626]/10"
                          }`}
                        >
                          {isConfirming ? (
                            "Confirm?"
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
