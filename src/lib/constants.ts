import type {
  ExpenseCategory,
  IncomeCategory,
  PaymentMode,
  TransactionCategory,
} from "@/types/finance";

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "Food & Dining",
  "Travel & Fuel",
  "Tech & Gear",
  "Studies",
  "Business",
  "Shopping",
  "Bills",
  "Other",
];

export const INCOME_CATEGORIES: IncomeCategory[] = [
  "Client Work",
  "Allowance",
  "Refund",
  "Other",
];

export const PAYMENT_MODES: PaymentMode[] = ["UPI", "Cash", "Card"];

export const DEFAULT_MONTHLY_BUDGET = 25000;

export const MONOCHROME_CHART_COLORS = [
  "#0A0A0A",
  "#404040",
  "#737373",
  "#A3A3A3",
  "#D4D4D4",
  "#262626",
  "#525252",
  "#E5E5E5",
];

export const CATEGORY_SHORT_LABELS: Record<TransactionCategory, string> = {
  "Food & Dining": "Food",
  "Travel & Fuel": "Travel",
  "Tech & Gear": "Tech",
  Studies: "Studies",
  Business: "Business",
  Shopping: "Shopping",
  Bills: "Bills",
  Other: "Other",
  "Client Work": "Client",
  Allowance: "Allowance",
  Refund: "Refund",
};
