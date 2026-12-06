"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_MODES,
} from "@/lib/constants";
import {
  fromDateInputValue,
  getDefaultDateInputForMonth,
  toDateInputValue,
} from "@/lib/format";
import { unlockAudioContext } from "@/lib/soundEffects";
import type {
  PaymentMode,
  Transaction,
  TransactionCategory,
  TransactionInput,
  TransactionType,
} from "@/types/finance";

interface QuickAddModalProps {
  open: boolean;
  monthKey: string;
  initialType?: TransactionType;
  editingTransaction: Transaction | null;
  customExpenseCategories?: string[];
  customIncomeCategories?: string[];
  onAddCategory: (type: TransactionType, name: string) => Promise<void>;
  onClose: () => void;
  onSave: (input: TransactionInput, editingId?: string) => Promise<void>;
}

export function QuickAddModal({
  open,
  monthKey,
  initialType = "expense",
  editingTransaction,
  customExpenseCategories = [],
  customIncomeCategories = [],
  onAddCategory,
  onClose,
  onSave,
}: QuickAddModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const amountInputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();

  const [type, setType] = useState<TransactionType>(
    () => editingTransaction?.type ?? initialType
  );
  const [amountStr, setAmountStr] = useState(() =>
    editingTransaction ? String(editingTransaction.amount) : ""
  );
  const [category, setCategory] = useState<TransactionCategory>(() => {
    if (editingTransaction) return editingTransaction.category;
    return initialType === "income" ? "Client Work" : "Food & Dining";
  });
  const [paymentMode, setPaymentMode] = useState<PaymentMode>(
    () => editingTransaction?.paymentMode ?? "UPI"
  );
  const [note, setNote] = useState(() => editingTransaction?.note ?? "");
  const [dateStr, setDateStr] = useState(() =>
    editingTransaction
      ? toDateInputValue(editingTransaction.date)
      : getDefaultDateInputForMonth(monthKey)
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addingCat, setAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");

  // Open/close native <dialog> with showModal()
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      // Focus oversized amount input after modal promotes to top layer
      requestAnimationFrame(() => {
        amountInputRef.current?.focus();
      });
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Light-dismiss fallback for browsers without native closedby support (Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };
    dialog.addEventListener("close", handleClose);

    let cleanupLightDismiss: (() => void) | undefined;
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        );
      };
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
      cleanupLightDismiss = () => {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      cleanupLightDismiss?.();
    };
  }, [onClose]);

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    setAddingCat(false);
    setNewCatName("");
    const validCategories: readonly string[] =
      nextType === "expense"
        ? [...EXPENSE_CATEGORIES, ...customExpenseCategories]
        : [...INCOME_CATEGORIES, ...customIncomeCategories];
    if (!validCategories.includes(category)) {
      setCategory(validCategories[0] as TransactionCategory);
    }
  };

  const handleCreateCategory = async () => {
    const trimmed = newCatName.trim();
    if (!trimmed) {
      setAddingCat(false);
      return;
    }
    await onAddCategory(type, trimmed);
    setCategory(trimmed);
    setNewCatName("");
    setAddingCat(false);
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9.]/g, "");
    // Allow at most one decimal point
    const parts = raw.split(".");
    const sanitized =
      parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : raw;
    setAmountStr(sanitized);
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    unlockAudioContext();
    const parsedAmount = parseFloat(amountStr);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Please enter a valid amount greater than ₹0.");
      amountInputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSave(
        {
          type,
          amount: Math.round(parsedAmount * 100) / 100,
          category,
          paymentMode,
          note: note.trim(),
          date: fromDateInputValue(dateStr),
        },
        editingTransaction?.id
      );
      dialogRef.current?.close();
    } catch {
      setError("Could not save entry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const categories = useMemo(
    () =>
      type === "expense"
        ? [...EXPENSE_CATEGORIES, ...customExpenseCategories]
        : [...INCOME_CATEGORIES, ...customIncomeCategories],
    [type, customExpenseCategories, customIncomeCategories]
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, string>)}
      className="m-auto mb-0 sm:mb-auto w-full max-w-md bg-white border border-[#E5E5E5] rounded-t-[32px] sm:rounded-[28px] p-0 text-[#0A0A0A] shadow-2xl"
    >
      <div className="p-5 sm:p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <h1
            id={titleId}
            className="text-base font-bold tracking-tight text-[#0A0A0A]"
          >
            {editingTransaction ? "Edit Entry" : "New Entry"}
          </h1>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#737373] hover:text-[#0A0A0A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {/* Segmented Type Switcher */}
          <div
            role="radiogroup"
            aria-label="Transaction type"
            className="grid grid-cols-2 p-1 rounded-xl bg-[#F4F4F5] border border-[#E5E5E5]"
          >
            {(["expense", "income"] as const).map((t) => {
              const active = type === t;
              return (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => handleTypeSwitch(t)}
                  className={`min-h-[40px] rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                    active
                      ? "bg-[#0A0A0A] text-white shadow-xs"
                      : "text-[#737373] hover:text-[#0A0A0A]"
                  }`}
                >
                  {t === "expense" ? "Expense" : "Income"}
                </button>
              );
            })}
          </div>

          {/* Oversized Amount Input */}
          <div className="rounded-2xl border border-[#E5E5E5] bg-[#FAFAFA] px-4 py-4 focus-within:border-[#0A0A0A] transition-colors">
            <label
              htmlFor="tx-amount"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-1"
            >
              Amount
            </label>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-[#737373] select-none">
                ₹
              </span>
              <input
                ref={amountInputRef}
                id="tx-amount"
                name="amount"
                type="text"
                inputMode="decimal"
                autoFocus
                autoComplete="off"
                enterKeyHint="next"
                value={amountStr}
                onChange={handleAmountChange}
                placeholder="0"
                className="w-full bg-transparent text-4xl font-extrabold tracking-tight text-[#0A0A0A] tabular-nums placeholder:text-[#D4D4D4] focus:outline-none"
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[50, 100, 500, 1000].map((inc) => (
                <button
                  key={inc}
                  type="button"
                  onClick={() => {
                    const current = parseFloat(amountStr) || 0;
                    setAmountStr(String(current + inc));
                    if (error) setError(null);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#E5E5E5] text-[11px] font-semibold text-[#737373] hover:text-[#0A0A0A] hover:border-[#0A0A0A] tabular-nums transition-colors cursor-pointer"
                >
                  +₹{inc.toLocaleString("en-IN")}
                </button>
              ))}
            </div>
          </div>

          {/* Category Selector Pills */}
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-2">
              Category
            </span>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => {
                const selected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      selected
                        ? "bg-[#0A0A0A] text-white border-[#0A0A0A]"
                        : "bg-white text-[#0A0A0A] border-[#E5E5E5] hover:bg-[#F4F4F5]"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}

              {!addingCat && (
                <button
                  type="button"
                  onClick={() => setAddingCat(true)}
                  className="min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold border border-dashed border-[#A3A3A3] bg-[#FAFAFA] text-[#0A0A0A] hover:border-[#0A0A0A] inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              )}
            </div>

            {addingCat && (
              <div className="mt-2.5 flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={40}
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleCreateCategory();
                    }
                  }}
                  placeholder="New category name..."
                  autoFocus
                  className="flex-1 min-h-[38px] rounded-xl border border-[#0A0A0A] bg-[#FAFAFA] px-3 text-xs font-medium text-[#0A0A0A] placeholder:text-[#A3A3A3] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleCreateCategory}
                  aria-label="Save new category"
                  className="min-h-[38px] px-3 rounded-xl bg-[#0A0A0A] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddingCat(false);
                    setNewCatName("");
                  }}
                  aria-label="Cancel new category"
                  className="w-9 h-9 rounded-xl border border-[#E5E5E5] text-[#737373] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Payment Mode Toggle */}
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-2">
              Payment Mode
            </span>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_MODES.map((mode) => {
                const selected = paymentMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPaymentMode(mode)}
                    className={`min-h-[42px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      selected
                        ? "bg-[#0A0A0A] text-white border-[#0A0A0A]"
                        : "bg-white text-[#0A0A0A] border-[#E5E5E5] hover:bg-[#F4F4F5]"
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Note & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tx-note"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-1.5"
              >
                Note
              </label>
              <input
                id="tx-note"
                name="note"
                type="text"
                enterKeyHint="done"
                maxLength={80}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Coffee, Metro, Freelance..."
                className="w-full min-h-[44px] rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 text-sm text-[#0A0A0A] placeholder:text-[#A3A3A3] focus:outline-none focus:border-[#0A0A0A]"
              />
            </div>

            <div>
              <label
                htmlFor="tx-date"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-1.5"
              >
                Date
              </label>
              <input
                id="tx-date"
                name="date"
                type="date"
                required
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 text-sm text-[#0A0A0A] tabular-nums focus:outline-none focus:border-[#0A0A0A]"
              />
            </div>
          </div>

          {/* Error message */}
          {error && (
            <p role="alert" className="text-xs font-medium text-[#DC2626]">
              {error}
            </p>
          )}

          {/* Save Entry */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] rounded-[16px] bg-[#9B78FB] text-[#000000] border-[1.5px] border-[#000000] text-sm font-bold hover:bg-[#8B64F7] active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
          >
            {submitting
              ? "Saving..."
              : editingTransaction
              ? "Update Entry"
              : "Save Entry"}
          </button>
        </form>
      </div>
    </dialog>
  );
}
