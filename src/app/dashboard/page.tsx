"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useMonthlyTransactions } from "@/hooks/useMonthlyTransactions";
import { getMonthKey } from "@/lib/format";
import { DEFAULT_MONTHLY_BUDGET } from "@/lib/constants";
import { BrandMark } from "@/components/BrandMark";
import { TopHeader } from "@/components/TopHeader";
import { BottomDock } from "@/components/BottomDock";
import { OverviewTab } from "@/components/OverviewTab";
import { AnalyticsTab } from "@/components/AnalyticsTab";
import { LedgerTab } from "@/components/LedgerTab";
import { BudgetsTab } from "@/components/BudgetsTab";
import { QuickAddModal } from "@/components/QuickAddModal";
import { ImportCsvModal } from "@/components/ImportCsvModal";
import {
  TransactionFeedbackOverlay,
  type FeedbackPayload,
} from "@/components/TransactionFeedbackOverlay";
import type {
  DashboardTab,
  Transaction,
  TransactionInput,
  TransactionType,
} from "@/types/finance";

export default function DashboardPage() {
  const {
    user,
    userProfile,
    loading: authLoading,
    logout,
    updateDefaultBudget,
    addCustomCategory,
  } = useAuth();
  const router = useRouter();

  const [monthKey, setMonthKey] = useState<string>(() => getMonthKey(new Date()));
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [modalOpen, setModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [initialTxType, setInitialTxType] = useState<TransactionType>("expense");
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [feedback, setFeedback] = useState<FeedbackPayload | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  }, []);

  const defaultBudget =
    userProfile?.defaultMonthlyBudget || DEFAULT_MONTHLY_BUDGET;

  const {
    transactions,
    summary,
    loading: txLoading,
    error: txError,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    setMonthBudget,
    setCategoryBudget,
  } = useMonthlyTransactions(user?.uid, monthKey, defaultBudget);

  // Keyboard shortcut: press 'n' outside inputs to open Quick-Add
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (modalOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key.toLowerCase() === "n" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setEditingTx(null);
        setModalOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  const handleOpenNew = useCallback((initialType: TransactionType = "expense") => {
    setEditingTx(null);
    setInitialTxType(initialType);
    setModalOpen(true);
  }, []);

  const handleEdit = useCallback((tx: Transaction) => {
    setEditingTx(tx);
    setModalOpen(true);
  }, []);

  const handleSaveEntry = useCallback(
    async (input: TransactionInput, editingId?: string) => {
      if (editingId) {
        await updateTransaction(editingId, input);
        showToast("Entry updated");
      } else {
        // Trigger full-screen sensory confirmation immediately while optimistic update + Firestore write run
        setFeedback({ type: input.type, amount: input.amount });
        await addTransaction(input);
      }
      // If entry date belongs to a different month than currently viewed, switch to that month
      const entryMonth = getMonthKey(input.date);
      if (entryMonth !== monthKey) {
        setMonthKey(entryMonth);
      }
    },
    [addTransaction, updateTransaction, monthKey, showToast]
  );

  const handleDeleteEntry = useCallback(
    async (txId: string) => {
      await deleteTransaction(txId);
      showToast("Entry deleted");
    },
    [deleteTransaction, showToast]
  );

  const handleSaveBudget = useCallback(
    async (amount: number) => {
      await Promise.all([setMonthBudget(amount), updateDefaultBudget(amount)]);
      showToast("Monthly budget updated");
    },
    [setMonthBudget, updateDefaultBudget, showToast]
  );

  const handleLogout = useCallback(async () => {
    await logout();
    router.replace("/login");
  }, [logout, router]);

  if (authLoading || !user) {
    return (
      <main className="min-h-screen bg-swiss-grid flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 animate-pulse">
          <BrandMark size={36} />
          <span className="text-xs uppercase tracking-widest text-[#737373]">
            RAZANCE Tracker
          </span>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col">
      <TopHeader
        monthKey={monthKey}
        onChangeMonth={setMonthKey}
        userProfile={userProfile}
        currentMonthBudget={summary.budgetLimit}
        onSaveBudget={handleSaveBudget}
        onOpenImportCsv={() => setImportModalOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 pt-5 pb-28">
        {txError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-[#DC2626]/25 bg-[#DC2626]/5 px-4 py-2.5 text-xs text-[#DC2626]"
          >
            {txError}
          </div>
        )}

        {activeTab === "overview" && (
          <OverviewTab
            monthKey={monthKey}
            userName={userProfile?.name}
            transactions={transactions}
            summary={summary}
            loading={txLoading}
            onViewAll={() => setActiveTab("ledger")}
            onOpenQuickAdd={handleOpenNew}
            onEditTransaction={handleEdit}
          />
        )}

        {activeTab === "analytics" && (
          <AnalyticsTab
            monthKey={monthKey}
            transactions={transactions}
            summary={summary}
            loading={txLoading}
          />
        )}

        {activeTab === "ledger" && (
          <LedgerTab
            monthKey={monthKey}
            transactions={transactions}
            loading={txLoading}
            onEdit={handleEdit}
            onDelete={handleDeleteEntry}
            onOpenImportCsv={() => setImportModalOpen(true)}
          />
        )}

        {activeTab === "budgets" && (
          <BudgetsTab
            monthKey={monthKey}
            transactions={transactions}
            summary={summary}
            customExpenseCategories={userProfile?.customExpenseCategories}
            loading={txLoading}
            onSaveBudget={handleSaveBudget}
            onSaveCategoryBudget={async (cat, limit) => {
              await setCategoryBudget(cat, limit);
              showToast(limit > 0 ? `${cat} cap updated` : `${cat} cap removed`);
            }}
          />
        )}

        {/* Subtle Page Footer */}
        <footer className="mt-10 pt-4 border-t border-[#E5E5E5] text-center">
          <a
            href="https://raizian.in"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-neutral-500 tracking-wide hover:text-[#0A0A0A] transition-colors"
          >
            Powered by Raizian.in
          </a>
        </footer>
      </main>

      {/* Confirmation Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 rounded-full bg-[#0A0A0A] text-white text-xs font-semibold px-4 py-2 shadow-lg"
        >
          {toast}
        </div>
      )}

      <BottomDock
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenQuickAdd={() => handleOpenNew("expense")}
      />

      <QuickAddModal
        key={`${modalOpen ? "open" : "closed"}-${editingTx?.id ?? initialTxType}-${monthKey}`}
        open={modalOpen}
        monthKey={monthKey}
        initialType={initialTxType}
        editingTransaction={editingTx}
        customExpenseCategories={userProfile?.customExpenseCategories}
        customIncomeCategories={userProfile?.customIncomeCategories}
        onAddCategory={async (type, name) => {
          await addCustomCategory(type, name);
          showToast(`Added "${name}" category`);
        }}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveEntry}
      />

      <ImportCsvModal
        key={importModalOpen ? "import-open" : "import-closed"}
        open={importModalOpen}
        uid={user.uid}
        defaultMonthlyBudget={defaultBudget}
        onClose={() => setImportModalOpen(false)}
        onSuccess={(importedCount, monthCount) => {
          showToast(
            `Imported ${importedCount} transactions across ${monthCount} ${
              monthCount === 1 ? "month" : "months"
            }`
          );
        }}
      />

      <TransactionFeedbackOverlay
        feedback={feedback}
        onComplete={() => setFeedback(null)}
      />
    </div>
  );
}
