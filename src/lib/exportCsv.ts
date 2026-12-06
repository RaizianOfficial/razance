import {
  Timestamp,
  collection,
  getDocs,
  orderBy,
  query,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { toDateInputValue } from "@/lib/format";
import type { Transaction } from "@/types/finance";

function escapeCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportTransactionsToCsv(
  scopeLabel: string,
  transactions: Transaction[]
): void {
  const headers = [
    "Date",
    "Type",
    "Title",
    "Category",
    "Amount (INR)",
    "Note",
  ];

  const rows = transactions.map((tx) => {
    const rawNote = (tx.note || "").trim();
    const parts = rawNote.split(" — ");
    const title = parts[0] || tx.category;
    const note = parts.length > 1 ? parts.slice(1).join(" — ") : "";

    return [
      toDateInputValue(tx.date),
      tx.type,
      title,
      tx.category,
      String(tx.amount),
      note,
    ];
  });

  const csvContent = [
    headers.map(escapeCsvField).join(","),
    ...rows.map((row) => row.map(escapeCsvField).join(",")),
  ].join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  triggerDownload(blob, `razance-${scopeLabel}.csv`);
}

export function downloadSampleCsv(): void {
  const sample = [
    "Date,Type,Title,Category,Amount (INR),Note",
    "2026-12-06,expense,Blue Tokai Coffee,Food & Dining,320,Morning espresso",
    "2026-12-05,expense,Delhi Metro,Travel / Transport,60,Commute",
    "2026-12-01,income,Acme Design Sprint,Freelance / Work,15000,Milestone 1",
  ].join("\r\n");

  const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
  triggerDownload(blob, "razance-sample.csv");
}

export interface MonthBackupBlock {
  monthKey: string;
  budgetLimit: number;
  totalIncome: number;
  totalExpense: number;
  transactions: Array<{
    id: string;
    type: string;
    amount: number;
    category: string;
    paymentMode: string;
    note: string;
    date: string;
  }>;
}

export function exportTransactionsToJson(
  scopeLabel: string,
  months: MonthBackupBlock[]
): void {
  const payload = {
    app: "RAZANCE Tracker",
    exportedAt: new Date().toISOString(),
    scope: scopeLabel,
    months,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8;",
  });
  triggerDownload(blob, `razance-backup-${scopeLabel}.json`);
}

export async function fetchAllTimeBackupData(uid: string): Promise<{
  transactions: Transaction[];
  months: MonthBackupBlock[];
}> {
  const monthsSnap = await getDocs(collection(db, "users", uid, "months"));
  const allTransactions: Transaction[] = [];
  const monthBlocks: MonthBackupBlock[] = [];

  for (const monthDoc of monthsSnap.docs) {
    const monthKey = monthDoc.id;
    const mData = monthDoc.data();
    const txSnap = await getDocs(
      query(
        collection(db, "users", uid, "months", monthKey, "transactions"),
        orderBy("date", "desc")
      )
    );

    const blockTxs: MonthBackupBlock["transactions"] = [];
    for (const d of txSnap.docs) {
      const data = d.data();
      const dateObj =
        data.date instanceof Timestamp
          ? data.date.toDate()
          : new Date(data.date || Date.now());
      const createdObj =
        data.createdAt instanceof Timestamp
          ? data.createdAt.toDate()
          : new Date(data.createdAt || Date.now());

      const tx: Transaction = {
        id: d.id,
        type: data.type === "income" ? "income" : "expense",
        amount: typeof data.amount === "number" ? data.amount : 0,
        category: data.category || "Other",
        paymentMode: data.paymentMode || "UPI",
        note: typeof data.note === "string" ? data.note : "",
        date: dateObj,
        createdAt: createdObj,
      };
      allTransactions.push(tx);
      blockTxs.push({
        id: tx.id,
        type: tx.type,
        amount: tx.amount,
        category: tx.category,
        paymentMode: tx.paymentMode,
        note: tx.note,
        date: toDateInputValue(tx.date),
      });
    }

    monthBlocks.push({
      monthKey,
      budgetLimit:
        typeof mData.budgetLimit === "number" ? mData.budgetLimit : 25000,
      totalIncome:
        typeof mData.totalIncome === "number" ? mData.totalIncome : 0,
      totalExpense:
        typeof mData.totalExpense === "number" ? mData.totalExpense : 0,
      transactions: blockTxs,
    });
  }

  allTransactions.sort((a, b) => b.date.getTime() - a.date.getTime());
  monthBlocks.sort((a, b) => a.monthKey.localeCompare(b.monthKey));

  return { transactions: allTransactions, months: monthBlocks };
}
