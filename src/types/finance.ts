export type TransactionType = "expense" | "income";

export type PaymentMode = "UPI" | "Cash" | "Card";

export type ExpenseCategory =
  | "Food & Dining"
  | "Travel & Fuel"
  | "Tech & Gear"
  | "Studies"
  | "Business"
  | "Shopping"
  | "Bills"
  | "Other";

export type IncomeCategory =
  | "Client Work"
  | "Allowance"
  | "Refund"
  | "Other";

export type TransactionCategory = ExpenseCategory | IncomeCategory | (string & {});

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  paymentMode: PaymentMode;
  note: string;
  date: Date;
  createdAt: Date;
}

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  paymentMode: PaymentMode;
  note: string;
  date: Date;
}

export interface MonthSummary {
  budgetLimit: number;
  totalIncome: number;
  totalExpense: number;
  categoryBudgets: Record<string, number>;
}

export interface UserProfile {
  name: string;
  email: string;
  photoURL: string;
  defaultMonthlyBudget: number;
  customExpenseCategories: string[];
  customIncomeCategories: string[];
}

export type DashboardTab = "overview" | "analytics" | "ledger" | "budgets";

export type LedgerFilter = "all" | "expense" | "income" | "UPI" | "Cash" | "Card";
