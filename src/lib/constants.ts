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
  "#000000",
  "#9B78FB",
  "#FDE6A5",
  "#737373",
  "#D4D4D4",
  "#404040",
  "#A3A3A3",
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
