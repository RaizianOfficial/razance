import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { DEFAULT_MONTHLY_BUDGET } from "@/lib/constants";
import type { PaymentMode, TransactionType } from "@/types/finance";

export interface ParsedCsvTransaction {
  docId: string;
  monthKey: string;
  type: TransactionType;
  amount: number;
  category: string;
  paymentMode: PaymentMode;
  note: string;
  date: Date;
}

export interface MonthImportBreakdown {
  monthKey: string;
  count: number;
  totalIncome: number;
  totalExpense: number;
}

export interface CsvParseResult {
  transactions: ParsedCsvTransaction[];
  months: MonthImportBreakdown[];
  skippedRows: number;
}

/**
 * RFC-4180 compliant CSV parser handling quoted fields, embedded commas, and escaped quotes.
 */
export function parseRfc4180Csv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, ""); // strip UTF-8 BOM if present
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        currentRow.push(currentField);
        currentField = "";
      } else if (ch === "\r" && next === "\n") {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = "";
        i++;
      } else if (ch === "\n" || ch === "\r") {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = "";
      } else {
        currentField += ch;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows.filter((row) => row.some((cell) => cell.trim().length > 0));
}

function mapLegacyCategory(
  rawCategory: string,
  type: TransactionType
): { category: string; appendTag: string | null } {
  const trimmed = rawCategory.trim();
  const lower = trimmed.toLowerCase();

  if (lower === "food & snacks") {
    return { category: "Food & Dining", appendTag: null };
  }
  if (lower === "travel / transport") {
    return { category: "Travel & Fuel", appendTag: null };
  }
  if (lower === "education / books") {
    return { category: "Studies", appendTag: null };
  }
  if (lower === "mobile recharge / internet" || lower === "subscriptions") {
    return { category: "Bills", appendTag: null };
  }
  if (
    lower === "shopping / clothes" ||
    lower === "family / home" ||
    lower === "gifts / donations"
  ) {
    return { category: "Shopping", appendTag: null };
  }
  if (lower === "freelance / work") {
    return { category: "Client Work", appendTag: null };
  }
  if (lower === "pocket money") {
    return { category: "Allowance", appendTag: null };
  }
  if (lower === "gift" && type === "income") {
    return { category: "Other", appendTag: null };
  }
  if (
    lower === "entertainment / games" ||
    lower === "savings / investment" ||
    lower === "other expense"
  ) {
    return { category: "Other", appendTag: `[${trimmed}]` };
  }

  return {
    category: (trimmed || "Other").slice(0, 50),
    appendTag: null,
  };
}

function buildDeterministicDocId(
  dateStr: string,
  type: TransactionType,
  amount: number,
  title: string,
  rowIndex: number
): string {
  const slug = (title || `row_${rowIndex}`)
    .trim()
    .replace(/\s+/g, "_")
    .replace(/\//g, "-")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 60);
  return `csv_${dateStr}_${type}_${amount}_${slug || rowIndex}`;
}

export function parseLegacyCsvFile(csvText: string): CsvParseResult {
  const rows = parseRfc4180Csv(csvText);
  if (rows.length < 2) {
    return { transactions: [], months: [], skippedRows: 0 };
  }

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const colIdx = (candidates: string[]) =>
    headers.findIndex((h) => candidates.includes(h));

  const dateIdx = colIdx(["date"]);
  const typeIdx = colIdx(["type"]);
  const titleIdx = colIdx(["title"]);
  const catIdx = colIdx(["category"]);
  const amountIdx = colIdx(["amount (inr)", "amount"]);
  const noteIdx = colIdx(["note", "notes"]);
  const modeIdx = colIdx(["payment mode", "paymentmode", "mode"]);

  if (dateIdx === -1 || typeIdx === -1 || amountIdx === -1) {
    throw new Error(
      "CSV must include Date, Type, and Amount (INR) columns."
    );
  }

  const transactions: ParsedCsvTransaction[] = [];
  const monthMap = new Map<string, MonthImportBreakdown>();
  let skippedRows = 0;

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const dateStr = (row[dateIdx] || "").trim();
    const dateMatch = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.exec(
      dateStr
    );
    if (!dateMatch) {
      skippedRows++;
      continue;
    }

    const monthKey = `${dateMatch[1]}-${dateMatch[2]}`;
    const rawType = (row[typeIdx] || "").trim().toLowerCase();
    const type: TransactionType =
      rawType === "income" ? "income" : "expense";

    const rawAmount = (row[amountIdx] || "").replace(/[₹,\s]/g, "");
    const amount = Number(rawAmount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000) {
      skippedRows++;
      continue;
    }

    const title = titleIdx !== -1 ? (row[titleIdx] || "").trim() : "";
    const rawNote = noteIdx !== -1 ? (row[noteIdx] || "").trim() : "";
    const rawCategory = catIdx !== -1 ? (row[catIdx] || "").trim() : "Other";

    const { category, appendTag } = mapLegacyCategory(rawCategory, type);

    let mergedNote =
      title && rawNote
        ? `${title} — ${rawNote}`
        : title || rawNote || "Imported Entry";

    if (appendTag && !mergedNote.includes(appendTag)) {
      mergedNote = `${mergedNote} ${appendTag}`;
    }
    mergedNote = mergedNote.slice(0, 120);

    const rawMode = modeIdx !== -1 ? (row[modeIdx] || "").trim() : "";
    const paymentMode: PaymentMode =
      rawMode === "Cash" || rawMode === "Card" || rawMode === "UPI"
        ? rawMode
        : "UPI";

    const year = Number(dateMatch[1]);
    const month = Number(dateMatch[2]) - 1;
    const day = Number(dateMatch[3]);
    const date = new Date(year, month, day, 12, 0, 0);

    const docId = buildDeterministicDocId(
      dateStr,
      type,
      amount,
      title || rawNote,
      i
    );

    transactions.push({
      docId,
      monthKey,
      type,
      amount: Math.round(amount * 100) / 100,
      category,
      paymentMode,
      note: mergedNote,
      date,
    });

    const existing = monthMap.get(monthKey) || {
      monthKey,
      count: 0,
      totalIncome: 0,
      totalExpense: 0,
    };
    existing.count += 1;
    if (type === "income") existing.totalIncome += amount;
    else existing.totalExpense += amount;
    monthMap.set(monthKey, existing);
  }

  const months = Array.from(monthMap.values()).sort((a, b) =>
    a.monthKey.localeCompare(b.monthKey)
  );

  return { transactions, months, skippedRows };
}

export function parseJsonBackupFile(jsonText: string): CsvParseResult {
  const data = JSON.parse(jsonText) as {
    months?: Array<{
      monthKey?: string;
      transactions?: Array<{
        id?: string;
        type?: string;
        amount?: number;
        category?: string;
        paymentMode?: string;
        note?: string;
        date?: string;
      }>;
    }>;
  };

  if (!data || !Array.isArray(data.months)) {
    throw new Error("Invalid RAZANCE JSON backup format.");
  }

  const transactions: ParsedCsvTransaction[] = [];
  const monthMap = new Map<string, MonthImportBreakdown>();
  let skippedRows = 0;

  for (const monthBlock of data.months) {
    const txs = Array.isArray(monthBlock.transactions)
      ? monthBlock.transactions
      : [];

    for (let i = 0; i < txs.length; i++) {
      const tx = txs[i];
      const dateStr = typeof tx.date === "string" ? tx.date.slice(0, 10) : "";
      const dateMatch = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.exec(
        dateStr
      );
      if (!dateMatch) {
        skippedRows++;
        continue;
      }

      const monthKey = `${dateMatch[1]}-${dateMatch[2]}`;
      const type: TransactionType =
        tx.type === "income" ? "income" : "expense";
      const amount = typeof tx.amount === "number" ? tx.amount : Number(tx.amount);
      if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000) {
        skippedRows++;
        continue;
      }

      const category =
        typeof tx.category === "string" && tx.category.trim()
          ? tx.category.trim().slice(0, 50)
          : "Other";
      const paymentMode: PaymentMode =
        tx.paymentMode === "Cash" ||
        tx.paymentMode === "Card" ||
        tx.paymentMode === "UPI"
          ? tx.paymentMode
          : "UPI";
      const note =
        typeof tx.note === "string" ? tx.note.trim().slice(0, 120) : "";

      const date = new Date(
        Number(dateMatch[1]),
        Number(dateMatch[2]) - 1,
        Number(dateMatch[3]),
        12,
        0,
        0
      );

      const docId =
        typeof tx.id === "string" && tx.id.trim()
          ? tx.id.trim().replace(/\//g, "-").slice(0, 100)
          : buildDeterministicDocId(dateStr, type, amount, note, i);

      transactions.push({
        docId,
        monthKey,
        type,
        amount: Math.round(amount * 100) / 100,
        category,
        paymentMode,
        note,
        date,
      });

      const existing = monthMap.get(monthKey) || {
        monthKey,
        count: 0,
        totalIncome: 0,
        totalExpense: 0,
      };
      existing.count += 1;
      if (type === "income") existing.totalIncome += amount;
      else existing.totalExpense += amount;
      monthMap.set(monthKey, existing);
    }
  }

  const months = Array.from(monthMap.values()).sort((a, b) =>
    a.monthKey.localeCompare(b.monthKey)
  );

  return { transactions, months, skippedRows };
}

export async function importCsvTransactionsToFirestore(
  uid: string,
  parsed: CsvParseResult,
  defaultMonthlyBudget: number = DEFAULT_MONTHLY_BUDGET
): Promise<{ importedCount: number; monthCount: number }> {
  if (!uid || parsed.transactions.length === 0) {
    return { importedCount: 0, monthCount: 0 };
  }

  // Group by monthKey so we can preserve existing createdAt on deterministic re-imports
  const byMonth = new Map<string, ParsedCsvTransaction[]>();
  for (const tx of parsed.transactions) {
    const list = byMonth.get(tx.monthKey) || [];
    list.push(tx);
    byMonth.set(tx.monthKey, list);
  }

  const existingCreatedAtMap = new Map<string, Timestamp>();
  for (const monthKey of byMonth.keys()) {
    const txSnap = await getDocs(
      collection(db, "users", uid, "months", monthKey, "transactions")
    );
    for (const d of txSnap.docs) {
      const created = d.data().createdAt;
      if (created instanceof Timestamp) {
        existingCreatedAtMap.set(`${monthKey}:${d.id}`, created);
      }
    }
  }

  // Chunk writes at 450 operations per writeBatch
  const CHUNK_SIZE = 450;
  const nowTimestamp = Timestamp.now();

  for (let i = 0; i < parsed.transactions.length; i += CHUNK_SIZE) {
    const chunk = parsed.transactions.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);

    for (const tx of chunk) {
      const txRef = doc(
        db,
        "users",
        uid,
        "months",
        tx.monthKey,
        "transactions",
        tx.docId
      );
      const existingCreated = existingCreatedAtMap.get(
        `${tx.monthKey}:${tx.docId}`
      );

      batch.set(txRef, {
        type: tx.type,
        amount: tx.amount,
        category: tx.category,
        paymentMode: tx.paymentMode,
        note: tx.note,
        date: Timestamp.fromDate(tx.date),
        createdAt: existingCreated || nowTimestamp,
      });
    }

    await batch.commit();
  }

  // Recalculate totalIncome and totalExpense for each affected month from its subcollection
  for (const monthKey of byMonth.keys()) {
    const monthRef = doc(db, "users", uid, "months", monthKey);
    const [monthSnap, txSnap] = await Promise.all([
      getDoc(monthRef),
      getDocs(collection(db, "users", uid, "months", monthKey, "transactions")),
    ]);

    let totalIncome = 0;
    let totalExpense = 0;
    for (const d of txSnap.docs) {
      const data = d.data();
      const amt = typeof data.amount === "number" ? data.amount : 0;
      if (data.type === "income") totalIncome += amt;
      else totalExpense += amt;
    }

    const currentMonthData = monthSnap.exists() ? monthSnap.data() : {};
    const budgetLimit =
      typeof currentMonthData.budgetLimit === "number" &&
      currentMonthData.budgetLimit > 0
        ? currentMonthData.budgetLimit
        : defaultMonthlyBudget;

    await setDoc(
      monthRef,
      {
        budgetLimit,
        totalIncome: Math.round(totalIncome * 100) / 100,
        totalExpense: Math.round(totalExpense * 100) / 100,
        ...(currentMonthData.categoryBudgets
          ? { categoryBudgets: currentMonthData.categoryBudgets }
          : {}),
      },
      { merge: true }
    );
  }

  return {
    importedCount: parsed.transactions.length,
    monthCount: byMonth.size,
  };
}
