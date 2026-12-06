import type { Transaction } from "@/types/finance";
import { toDateInputValue } from "@/lib/format";

function escapeCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportTransactionsToCsv(
  monthKey: string,
  transactions: Transaction[]
): void {
  const headers = ["Date", "Type", "Category", "Payment Mode", "Amount (INR)", "Note"];
  const rows = transactions.map((tx) => [
    toDateInputValue(tx.date),
    tx.type,
    tx.category,
    tx.paymentMode,
    tx.amount.toFixed(2),
    tx.note || "",
  ]);

  const csvContent = [
    headers.map(escapeCsvField).join(","),
    ...rows.map((row) => row.map(escapeCsvField).join(",")),
  ].join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `razance-${monthKey}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
