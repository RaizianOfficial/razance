import type { TransactionType } from "@/types/finance";

const inrIntegerFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(
  amount: number,
  options?: { showSign?: boolean; type?: TransactionType; absolute?: boolean }
): string {
  const value = options?.absolute ? Math.abs(amount) : amount;
  const isWhole = Math.abs(value % 1) < 0.005;
  const formatted = isWhole
    ? inrIntegerFormatter.format(Math.abs(value))
    : inrDecimalFormatter.format(Math.abs(value));

  if (options?.showSign) {
    const sign =
      options.type === "income" ? "+" : options.type === "expense" ? "-" : value >= 0 ? "+" : "-";
    return `${sign}${formatted}`;
  }

  if (value < 0 && !options?.absolute) {
    return `-${formatted}`;
  }

  return formatted;
}

export function getMonthKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function parseMonthKey(monthKey: string): { year: number; monthIndex: number } {
  const [y, m] = monthKey.split("-").map(Number);
  return {
    year: Number.isFinite(y) ? y : new Date().getFullYear(),
    monthIndex: Number.isFinite(m) ? m - 1 : new Date().getMonth(),
  };
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const shifted = new Date(year, monthIndex + delta, 1);
  return getMonthKey(shifted);
}

export function formatMonthShort(monthKey: string): string {
  const { year, monthIndex } = parseMonthKey(monthKey);
  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    year: "numeric",
  }).format(new Date(year, monthIndex, 1));
}

export function formatMonthFull(monthKey: string): string {
  const { year, monthIndex } = parseMonthKey(monthKey);
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, monthIndex, 1));
}

export function getDaysInMonth(monthKey: string): number {
  const { year, monthIndex } = parseMonthKey(monthKey);
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function getDefaultDateInputForMonth(monthKey: string): string {
  const now = new Date();
  const currentKey = getMonthKey(now);
  if (monthKey === currentKey) {
    const day = String(now.getDate()).padStart(2, "0");
    return `${monthKey}-${day}`;
  }
  return `${monthKey}-01`;
}

export function toDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function fromDateInputValue(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function formatRelativeDateHeading(date: Date): string {
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((today.getTime() - target.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(target);
}

export function formatShortDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
  }).format(date);
}
