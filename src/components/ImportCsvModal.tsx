"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { CheckCircle2, FileSpreadsheet, Upload, X } from "lucide-react";
import { formatINR, formatMonthShort } from "@/lib/format";
import {
  importCsvTransactionsToFirestore,
  parseLegacyCsvFile,
  type CsvParseResult,
} from "@/lib/importCsv";

interface ImportCsvModalProps {
  open: boolean;
  uid: string;
  defaultMonthlyBudget: number;
  onClose: () => void;
  onSuccess: (importedCount: number, monthCount: number) => void;
}

export function ImportCsvModal({
  open,
  uid,
  defaultMonthlyBudget,
  onClose,
  onSuccess,
}: ImportCsvModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();

  const [fileName, setFileName] = useState<string | null>(null);
  const [parsed, setParsed] = useState<CsvParseResult | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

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

  const processFile = async (file: File) => {
    setError(null);
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Please select a valid .csv file.");
      return;
    }

    try {
      const text = await file.text();
      const result = parseLegacyCsvFile(text);
      if (result.transactions.length === 0) {
        setError("No valid transactions found in this CSV file.");
        setParsed(null);
        setFileName(null);
        return;
      }
      setFileName(file.name);
      setParsed(result);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to parse CSV file."
      );
      setParsed(null);
      setFileName(null);
    }
  };

  const handleConfirmImport = async () => {
    if (!parsed || !uid) return;
    setImporting(true);
    setError(null);
    try {
      const { importedCount, monthCount } =
        await importCsvTransactionsToFirestore(
          uid,
          parsed,
          defaultMonthlyBudget
        );
      onSuccess(importedCount, monthCount);
      dialogRef.current?.close();
    } catch (err) {
      console.error("CSV import failed:", err);
      setError("Failed to import transactions to Firestore. Please try again.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, string>)}
      className="m-auto mb-0 sm:mb-auto w-full max-w-md bg-white border border-[#E5E5E5] rounded-t-[32px] sm:rounded-[28px] p-0 text-[#0A0A0A] shadow-2xl"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1
              id={titleId}
              className="text-base font-bold tracking-tight text-[#0A0A0A]"
            >
              Import CSV Data
            </h1>
            <p className="text-xs text-[#737373] mt-0.5">
              Migrate legacy entries with duplicate protection
            </p>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close import modal"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#737373] hover:text-[#0A0A0A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* File Dropzone */}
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
            if (file) processFile(file);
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
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) processFile(file);
            }}
          />
          <div className="w-10 h-10 rounded-full bg-white border border-[#E5E5E5] flex items-center justify-center mx-auto mb-2.5 text-[#0A0A0A]">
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
                Drop your .csv file here, or tap to browse
              </p>
              <p className="text-[11px] text-[#737373] mt-1">
                Expected: Date, Type, Title, Category, Amount (INR), Note
              </p>
            </>
          )}
        </div>

        {/* Error */}
        {error && (
          <p
            role="alert"
            className="mt-3 text-xs font-medium text-[#DC2626] bg-[#DC2626]/5 border border-[#DC2626]/20 rounded-xl px-3 py-2"
          >
            {error}
          </p>
        )}

        {/* Preview Summary */}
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
              {importing ? "Importing to Firestore..." : "Confirm & Import"}
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
