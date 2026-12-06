"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
  Sparkles,
  Upload,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useMonthlyTransactions } from "@/hooks/useMonthlyTransactions";
import { DEFAULT_MONTHLY_BUDGET } from "@/lib/constants";
import {
  downloadSampleCsv,
  exportTransactionsToCsv,
  exportTransactionsToJson,
  fetchAllTimeBackupData,
} from "@/lib/exportCsv";
import {
  formatINR,
  formatMonthShort,
  getMonthKey,
  toDateInputValue,
} from "@/lib/format";
import {
  importCsvTransactionsToFirestore,
  parseJsonBackupFile,
  parseLegacyCsvFile,
  type CsvParseResult,
} from "@/lib/importCsv";
import { BrandMark } from "@/components/BrandMark";
import { TopHeader } from "@/components/TopHeader";

const AI_CONVERSION_PROMPT = `I am migrating my financial records to RAZANCE Tracker. Please convert my attached CSV/Excel file into a clean, valid CSV file matching this exact schema:

**Required Columns (Exact Header Names):**
\`Date,Type,Title,Category,Amount (INR),Note\`

**Formatting Rules:**
1. **Date:** Strictly \`YYYY-MM-DD\` format (e.g., \`2026-12-06\`).
2. **Type:** Strictly lowercase \`expense\` or \`income\`.
3. **Title:** Short merchant, item, or source name (e.g., \`Swiggy\`, \`Freelance Client\`, \`Metro Card\`).
4. **Category:** Map each row to the closest match from: \`Food & Snacks\`, \`Travel / Transport\`, \`Education / Books\`, \`Mobile Recharge / Internet\`, \`Subscriptions\`, \`Shopping / Clothes\`, \`Family / Home\`, \`Gifts / Donations\`, \`Entertainment / Games\`, \`Savings / Investment\`, \`Freelance / Work\`, \`Pocket money\`, \`Gift\`, or \`Other expense\`.
5. **Amount (INR):** Plain positive numbers only—remove currency symbols (\`₹\`, \`Rs.\`), commas, or negative signs (e.g., \`1250\` not \`₹1,250.00\`).
6. **Note:** Keep any extra description here, or leave blank if none.

Output ONLY the final downloadable CSV file (or raw CSV code block) with zero extra commentary.`;

export default function DataManagementPage() {
  const {
    user,
    userProfile,
    loading: authLoading,
    logout,
    updateDefaultBudget,
  } = useAuth();
  const router = useRouter();

  const [monthKey, setMonthKey] = useState<string>(() =>
    getMonthKey(new Date())
  );
  const defaultBudget =
    userProfile?.defaultMonthlyBudget || DEFAULT_MONTHLY_BUDGET;

  const {
    transactions,
    summary,
    setMonthBudget,
  } = useMonthlyTransactions(user?.uid, monthKey, defaultBudget);

  // Import state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsed, setParsed] = useState<CsvParseResult | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  // Export state
  const [exportScope, setExportScope] = useState<"month" | "all">("month");
  const [exporting, setExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Prompt copy state
  const [copied, setCopied] = useState(false);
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
    }, 2800);
  }, []);

  const handleFileSelect = async (file: File) => {
    setImportError(null);
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".csv") && !lower.endsWith(".json")) {
      setImportError("Please select a valid .csv or .json file.");
      return;
    }

    try {
      const text = await file.text();
      const result = lower.endsWith(".json")
        ? parseJsonBackupFile(text)
        : parseLegacyCsvFile(text);

      if (result.transactions.length === 0) {
        setImportError("No valid transactions found in this file.");
        setParsed(null);
        setFileName(null);
        return;
      }

      setFileName(file.name);
      setParsed(result);
    } catch (err: unknown) {
      setImportError(
        err instanceof Error ? err.message : "Failed to parse uploaded file."
      );
      setParsed(null);
      setFileName(null);
    }
  };

  const handleConfirmImport = async () => {
    if (!parsed || !user) return;
    setImporting(true);
    setImportError(null);
    try {
      const { importedCount, monthCount } =
        await importCsvTransactionsToFirestore(
          user.uid,
          parsed,
          defaultBudget
        );
      showToast(
        `Imported ${importedCount} transactions across ${monthCount} ${
          monthCount === 1 ? "month" : "months"
        }`
      );
      setParsed(null);
      setFileName(null);
    } catch (err) {
      console.error("Bulk import error:", err);
      setImportError("Failed to import data to Firestore. Please try again.");
    } finally {
      setImporting(false);
    }
  };

  const handleExportCsv = async () => {
    if (!user) return;
    setExportNotice(null);
    setExporting(true);
    try {
      if (exportScope === "month") {
        if (transactions.length === 0) {
          setExportNotice(
            `No transactions recorded for ${formatMonthShort(monthKey)}.`
          );
          return;
        }
        exportTransactionsToCsv(monthKey, transactions);
        showToast(`Exported ${transactions.length} entries to CSV`);
      } else {
        const { transactions: allTxs } = await fetchAllTimeBackupData(user.uid);
        if (allTxs.length === 0) {
          setExportNotice("No transactions found in your history.");
          return;
        }
        exportTransactionsToCsv("all-time", allTxs);
        showToast(`Exported ${allTxs.length} entries to CSV`);
      }
    } finally {
      setExporting(false);
    }
  };

  const handleExportJson = async () => {
    if (!user) return;
    setExportNotice(null);
    setExporting(true);
    try {
      if (exportScope === "month") {
        if (transactions.length === 0) {
          setExportNotice(
            `No transactions recorded for ${formatMonthShort(monthKey)}.`
          );
          return;
        }
        exportTransactionsToJson(monthKey, [
          {
            monthKey,
            budgetLimit: summary.budgetLimit,
            totalIncome: summary.totalIncome,
            totalExpense: summary.totalExpense,
            transactions: transactions.map((tx) => ({
              id: tx.id,
              type: tx.type,
              amount: tx.amount,
              category: tx.category,
              paymentMode: tx.paymentMode,
              note: tx.note,
              date: toDateInputValue(tx.date),
            })),
          },
        ]);
        showToast("JSON backup downloaded");
      } else {
        const { transactions: allTxs, months } = await fetchAllTimeBackupData(
          user.uid
        );
        if (allTxs.length === 0) {
          setExportNotice("No transactions found in your history.");
          return;
        }
        exportTransactionsToJson("all-time", months);
        showToast("All-time JSON backup downloaded");
      }
    } finally {
      setExporting(false);
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(AI_CONVERSION_PROMPT);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast("Unable to access clipboard");
    }
  };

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
        onSaveBudget={async (amount) => {
          await Promise.all([setMonthBudget(amount), updateDefaultBudget(amount)]);
          showToast("Monthly budget updated");
        }}
        onLogout={async () => {
          await logout();
          router.replace("/login");
        }}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 pt-5 pb-16">
        {/* Sub-header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E5E5E5] px-3.5 py-2 text-xs font-semibold text-[#0A0A0A] hover:bg-[#F4F4F5] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Dashboard</span>
            </Link>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#0A0A0A]">
                Data Import &amp; Export
              </h1>
              <p className="text-xs text-[#737373]">
                Migrate records, download backups, or convert legacy CSVs
              </p>
            </div>
          </div>
        </div>

        {/* 2-Column Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {/* Left Column: Import & Export */}
          <div className="space-y-4">
            {/* Card 1: Import Data */}
            <section className="bg-white border border-[#E5E5E5] rounded-[28px] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-sm font-bold tracking-tight text-[#0A0A0A]">
                    Import Data (.csv or .json)
                  </h2>
                  <p className="text-xs text-[#737373] mt-0.5">
                    Supports RAZANCE format, legacy CSV, or JSON backup
                  </p>
                </div>
                <button
                  type="button"
                  onClick={downloadSampleCsv}
                  className="text-xs font-semibold text-[#0A0A0A] underline underline-offset-4 hover:text-[#737373] transition-colors cursor-pointer shrink-0"
                >
                  Download Sample CSV
                </button>
              </div>

              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleFileSelect(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`rounded-[22px] border-2 border-dashed p-6 text-center transition-colors cursor-pointer ${
                  dragOver
                    ? "border-[#0A0A0A] bg-[#F4F4F5]"
                    : "border-[#E5E5E5] bg-[#FAFAFA] hover:border-[#A3A3A3]"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.json,text/csv,application/json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileSelect(file);
                  }}
                />
                <div className="w-11 h-11 rounded-full bg-white border border-[#E5E5E5] flex items-center justify-center mx-auto mb-2.5 text-[#0A0A0A]">
                  {fileName ? (
                    <FileSpreadsheet className="w-5 h-5" />
                  ) : (
                    <Upload className="w-5 h-5" />
                  )}
                </div>
                {fileName ? (
                  <p className="text-xs font-semibold text-[#0A0A0A] truncate">
                    {fileName}
                  </p>
                ) : (
                  <>
                    <p className="text-xs font-semibold text-[#0A0A0A]">
                      Drop your .csv or .json file here, or click to browse
                    </p>
                    <p className="text-[11px] text-[#737373] mt-1">
                      Columns: Date, Type, Title, Category, Amount (INR), Note
                    </p>
                  </>
                )}
              </div>

              {importError && (
                <p
                  role="alert"
                  className="mt-3 text-xs font-medium text-[#DC2626] bg-[#DC2626]/5 border border-[#DC2626]/20 rounded-xl px-3 py-2"
                >
                  {importError}
                </p>
              )}

              {parsed && (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between rounded-[18px] bg-[#F4F4F5] px-4 py-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                      <span className="text-xs font-bold text-[#0A0A0A] tabular-nums">
                        {parsed.transactions.length} transactions ready
                      </span>
                    </div>
                    {parsed.skippedRows > 0 && (
                      <span className="text-[11px] text-[#737373] tabular-nums">
                        {parsed.skippedRows} skipped
                      </span>
                    )}
                  </div>

                  <div className="max-h-48 overflow-y-auto space-y-1.5 pr-0.5">
                    {parsed.months.map((m) => (
                      <div
                        key={m.monthKey}
                        className="flex items-center justify-between rounded-[14px] border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#0A0A0A]">
                            {formatMonthShort(m.monthKey)}
                          </p>
                          <p className="text-[11px] text-[#737373] tabular-nums">
                            {m.count} entries
                          </p>
                        </div>
                        <div className="text-right tabular-nums">
                          <p className="font-semibold text-[#16A34A]">
                            +{formatINR(m.totalIncome)}
                          </p>
                          <p className="font-semibold text-[#0A0A0A]">
                            -{formatINR(m.totalExpense)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={importing}
                    onClick={handleConfirmImport}
                    className="w-full min-h-[48px] rounded-[16px] bg-[#9B78FB] text-[#000000] border-[1.5px] border-[#000000] text-sm font-bold hover:bg-[#8B64F7] active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
                  >
                    {importing
                      ? "Importing to Firestore..."
                      : "Confirm & Import"}
                  </button>
                </div>
              )}
            </section>

            {/* Card 2: Export Your Data */}
            <section className="bg-white border border-[#E5E5E5] rounded-[28px] p-5 sm:p-6">
              <div className="mb-4">
                <h2 className="text-sm font-bold tracking-tight text-[#0A0A0A]">
                  Export Your Data
                </h2>
                <p className="text-xs text-[#737373] mt-0.5">
                  Download clean spreadsheets or full JSON backups
                </p>
              </div>

              {/* Scope Selector */}
              <div
                role="radiogroup"
                aria-label="Export scope"
                className="grid grid-cols-2 p-1 rounded-[16px] bg-[#F4F4F5] border border-[#E5E5E5] mb-4"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={exportScope === "month"}
                  onClick={() => {
                    setExportScope("month");
                    setExportNotice(null);
                  }}
                  className={`min-h-[40px] rounded-[12px] text-xs font-semibold transition-all cursor-pointer ${
                    exportScope === "month"
                      ? "bg-[#0A0A0A] text-white shadow-xs"
                      : "text-[#737373] hover:text-[#0A0A0A]"
                  }`}
                >
                  Current Month ({monthKey})
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={exportScope === "all"}
                  onClick={() => {
                    setExportScope("all");
                    setExportNotice(null);
                  }}
                  className={`min-h-[40px] rounded-[12px] text-xs font-semibold transition-all cursor-pointer ${
                    exportScope === "all"
                      ? "bg-[#0A0A0A] text-white shadow-xs"
                      : "text-[#737373] hover:text-[#0A0A0A]"
                  }`}
                >
                  All-Time History
                </button>
              </div>

              {exportNotice && (
                <p
                  role="status"
                  className="mb-3 text-xs text-[#737373] bg-[#FAFAFA] border border-[#E5E5E5] rounded-xl px-3.5 py-2.5"
                >
                  {exportNotice}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={handleExportCsv}
                  className="min-h-[46px] rounded-[16px] bg-[#9B78FB] text-[#000000] border-[1.5px] border-[#000000] text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-[#8B64F7] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Export CSV</span>
                </button>

                <button
                  type="button"
                  disabled={exporting}
                  onClick={handleExportJson}
                  className="min-h-[46px] rounded-[16px] border-[1.5px] border-[#000000] bg-[#FFFFFF] text-[#000000] text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-[#FDE6A5] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <FileJson className="w-4 h-4" />
                  <span>Export JSON Backup</span>
                </button>
              </div>
            </section>
          </div>

          {/* Right Column: Convert Any App's CSV via AI */}
          <section className="bg-white border border-[#E5E5E5] rounded-[28px] p-5 sm:p-6">
            <div className="flex items-start gap-3 mb-5">
              <div className="w-10 h-10 rounded-full bg-[#0A0A0A] text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold tracking-tight text-[#0A0A0A]">
                  Migrating from another app? Convert any CSV in 30 seconds
                </h2>
                <p className="text-xs text-[#737373] mt-0.5">
                  Use ChatGPT, Gemini, or Claude to reformat any bank or app export
                </p>
              </div>
            </div>

            {/* 3-Step Visual Guide */}
            <ol className="space-y-2.5 mb-5">
              <li className="flex items-start gap-3 rounded-[18px] bg-[#FAFAFA] border border-[#E5E5E5]/80 p-3">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#0A0A0A] text-white text-[11px] font-bold shrink-0">
                  1
                </span>
                <p className="text-xs text-[#0A0A0A] leading-relaxed">
                  <span className="font-bold">Step 1 — Copy Prompt:</span> Click
                  the button below to copy the exact schema conversion prompt.
                </p>
              </li>
              <li className="flex items-start gap-3 rounded-[18px] bg-[#FAFAFA] border border-[#E5E5E5]/80 p-3">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#0A0A0A] text-white text-[11px] font-bold shrink-0">
                  2
                </span>
                <p className="text-xs text-[#0A0A0A] leading-relaxed">
                  <span className="font-bold">Step 2 — Attach &amp; Convert:</span>{" "}
                  Open ChatGPT, Gemini, or Claude, attach your old app&apos;s
                  CSV/Excel file, paste the prompt, and send.
                </p>
              </li>
              <li className="flex items-start gap-3 rounded-[18px] bg-[#FAFAFA] border border-[#E5E5E5]/80 p-3">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#0A0A0A] text-white text-[11px] font-bold shrink-0">
                  3
                </span>
                <p className="text-xs text-[#0A0A0A] leading-relaxed">
                  <span className="font-bold">Step 3 — Download &amp; Import:</span>{" "}
                  Download the reconstructed <code className="font-mono">.csv</code>{" "}
                  file generated by the AI and drop it into the Import box on
                  this page.
                </p>
              </li>
            </ol>

            {/* Read-Only Monospace Prompt Box */}
            <div className="rounded-[20px] border border-[#E5E5E5] bg-[#FAFAFA] p-4">
              <pre className="text-[11px] leading-relaxed font-mono text-[#0A0A0A] whitespace-pre-wrap break-words max-h-64 overflow-y-auto">
                {AI_CONVERSION_PROMPT}
              </pre>
            </div>

            <button
              type="button"
              onClick={handleCopyPrompt}
              className={`mt-3 w-full min-h-[46px] rounded-[16px] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                copied
                  ? "bg-[#16A34A] text-white"
                  : "bg-[#0A0A0A] text-white hover:bg-[#262626]"
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Copied ✓</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy AI Prompt</span>
                </>
              )}
            </button>
          </section>
        </div>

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

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 rounded-full bg-[#0A0A0A] text-white text-xs font-semibold px-4 py-2 shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
