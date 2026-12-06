"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Timestamp,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { DEFAULT_MONTHLY_BUDGET } from "@/lib/constants";
import type {
  MonthSummary,
  Transaction,
  TransactionInput,
} from "@/types/finance";

interface UseMonthlyTransactionsResult {
  transactions: Transaction[];
  summary: MonthSummary;
  loading: boolean;
  error: string | null;
  addTransaction: (input: TransactionInput) => Promise<void>;
  updateTransaction: (txId: string, input: TransactionInput) => Promise<void>;
  deleteTransaction: (txId: string) => Promise<void>;
  setMonthBudget: (budgetLimit: number) => Promise<void>;
  setCategoryBudget: (category: string, limit: number) => Promise<void>;
}

export function useMonthlyTransactions(
  uid: string | undefined,
  monthKey: string,
  defaultMonthlyBudget: number = DEFAULT_MONTHLY_BUDGET
): UseMonthlyTransactionsResult {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<MonthSummary>({
    budgetLimit: defaultMonthlyBudget,
    totalIncome: 0,
    totalExpense: 0,
    categoryBudgets: {},
  });
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeKey = uid && monthKey ? `${uid}:${monthKey}` : null;

  useEffect(() => {
    if (!uid || !monthKey || !activeKey) {
      return;
    }

    const monthDocRef = doc(db, "users", uid, "months", monthKey);
    const txCollectionRef = collection(
      db,
      "users",
      uid,
      "months",
      monthKey,
      "transactions"
    );
    const txQuery = query(txCollectionRef, orderBy("date", "desc"));

    const unsubMonth = onSnapshot(
      monthDocRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setSummary({
            budgetLimit:
              typeof data.budgetLimit === "number" && data.budgetLimit > 0
                ? data.budgetLimit
                : defaultMonthlyBudget,
            totalIncome:
              typeof data.totalIncome === "number" ? data.totalIncome : 0,
            totalExpense:
              typeof data.totalExpense === "number" ? data.totalExpense : 0,
            categoryBudgets:
              data.categoryBudgets && typeof data.categoryBudgets === "object"
                ? (data.categoryBudgets as Record<string, number>)
                : {},
          });
        } else {
          setSummary((prev) => ({
            budgetLimit: defaultMonthlyBudget,
            totalIncome: prev.totalIncome,
            totalExpense: prev.totalExpense,
            categoryBudgets: {},
          }));
        }
      },
      (err) => {
        console.error("Month summary listener error:", err);
        setError("Failed to sync monthly summary.");
      }
    );

    const unsubTx = onSnapshot(
      txQuery,
      (snapshot) => {
        const list: Transaction[] = snapshot.docs.map((d) => {
          const data = d.data();
          const dateVal =
            data.date instanceof Timestamp
              ? data.date.toDate()
              : new Date(data.date || Date.now());
          const createdVal =
            data.createdAt instanceof Timestamp
              ? data.createdAt.toDate()
              : new Date(data.createdAt || Date.now());

          return {
            id: d.id,
            type: data.type === "income" ? "income" : "expense",
            amount: typeof data.amount === "number" ? data.amount : 0,
            category: data.category || "Other",
            paymentMode: data.paymentMode || "UPI",
            note: typeof data.note === "string" ? data.note : "",
            date: dateVal,
            createdAt: createdVal,
          };
        });

        list.sort((a, b) => {
          const dateDiff = b.date.getTime() - a.date.getTime();
          if (dateDiff !== 0) return dateDiff;
          return b.createdAt.getTime() - a.createdAt.getTime();
        });

        setTransactions(list);

        // Compute live totals from transactions as source of truth
        let income = 0;
        let expense = 0;
        for (const tx of list) {
          if (tx.type === "income") income += tx.amount;
          else expense += tx.amount;
        }
        setSummary((prev) => ({
          ...prev,
          totalIncome: income,
          totalExpense: expense,
        }));
        setError(null);
        setLoadedKey(activeKey);
      },
      (err) => {
        console.error("Transactions listener error:", err);
        setError("Failed to load transactions.");
        setLoadedKey(activeKey);
      }
    );

    return () => {
      unsubMonth();
      unsubTx();
    };
  }, [uid, monthKey, activeKey, defaultMonthlyBudget]);

  const loading = Boolean(activeKey && loadedKey !== activeKey);
  const visibleTransactions = activeKey && loadedKey === activeKey ? transactions : [];
  const visibleSummary: MonthSummary =
    activeKey && loadedKey === activeKey
      ? summary
      : {
          budgetLimit: defaultMonthlyBudget,
          totalIncome: 0,
          totalExpense: 0,
          categoryBudgets: {},
        };

  const addTransaction = useCallback(
    async (input: TransactionInput) => {
      if (!uid) return;
      const monthRef = doc(db, "users", uid, "months", monthKey);
      const txRef = doc(
        collection(db, "users", uid, "months", monthKey, "transactions")
      );
      const now = new Date();

      const optimisticTx: Transaction = {
        id: txRef.id,
        ...input,
        createdAt: now,
      };

      // Optimistic state update
      setTransactions((prev) =>
        [optimisticTx, ...prev].sort(
          (a, b) => b.date.getTime() - a.date.getTime()
        )
      );
      setSummary((prev) => ({
        ...prev,
        totalIncome:
          prev.totalIncome + (input.type === "income" ? input.amount : 0),
        totalExpense:
          prev.totalExpense + (input.type === "expense" ? input.amount : 0),
      }));

      try {
        await runTransaction(db, async (transaction) => {
          const monthSnap = await transaction.get(monthRef);
          const current = monthSnap.exists()
            ? monthSnap.data()
            : {
                budgetLimit: defaultMonthlyBudget,
                totalIncome: 0,
                totalExpense: 0,
              };

          const nextIncome =
            (typeof current.totalIncome === "number" ? current.totalIncome : 0) +
            (input.type === "income" ? input.amount : 0);
          const nextExpense =
            (typeof current.totalExpense === "number"
              ? current.totalExpense
              : 0) + (input.type === "expense" ? input.amount : 0);

          transaction.set(
            monthRef,
            {
              budgetLimit:
                typeof current.budgetLimit === "number" &&
                current.budgetLimit > 0
                  ? current.budgetLimit
                  : defaultMonthlyBudget,
              totalIncome: nextIncome,
              totalExpense: nextExpense,
            },
            { merge: true }
          );

          transaction.set(txRef, {
            type: input.type,
            amount: input.amount,
            category: input.category,
            paymentMode: input.paymentMode,
            note: input.note.trim(),
            date: Timestamp.fromDate(input.date),
            createdAt: Timestamp.fromDate(now),
          });
        });
      } catch (err) {
        console.error("Add transaction failed:", err);
        throw err;
      }
    },
    [uid, monthKey, defaultMonthlyBudget]
  );

  const updateTransaction = useCallback(
    async (txId: string, input: TransactionInput) => {
      if (!uid) return;
      const monthRef = doc(db, "users", uid, "months", monthKey);
      const txRef = doc(
        db,
        "users",
        uid,
        "months",
        monthKey,
        "transactions",
        txId
      );

      await runTransaction(db, async (transaction) => {
        const [monthSnap, txSnap] = await Promise.all([
          transaction.get(monthRef),
          transaction.get(txRef),
        ]);

        if (!txSnap.exists()) return;
        const oldData = txSnap.data();
        const oldType = oldData.type === "income" ? "income" : "expense";
        const oldAmount =
          typeof oldData.amount === "number" ? oldData.amount : 0;

        const current = monthSnap.exists()
          ? monthSnap.data()
          : {
              budgetLimit: defaultMonthlyBudget,
              totalIncome: 0,
              totalExpense: 0,
            };

        let nextIncome =
          typeof current.totalIncome === "number" ? current.totalIncome : 0;
        let nextExpense =
          typeof current.totalExpense === "number" ? current.totalExpense : 0;

        if (oldType === "income") nextIncome = Math.max(0, nextIncome - oldAmount);
        else nextExpense = Math.max(0, nextExpense - oldAmount);

        if (input.type === "income") nextIncome += input.amount;
        else nextExpense += input.amount;

        transaction.set(
          monthRef,
          {
            budgetLimit:
              typeof current.budgetLimit === "number" && current.budgetLimit > 0
                ? current.budgetLimit
                : defaultMonthlyBudget,
            totalIncome: nextIncome,
            totalExpense: nextExpense,
          },
          { merge: true }
        );

        transaction.update(txRef, {
          type: input.type,
          amount: input.amount,
          category: input.category,
          paymentMode: input.paymentMode,
          note: input.note.trim(),
          date: Timestamp.fromDate(input.date),
        });
      });
    },
    [uid, monthKey, defaultMonthlyBudget]
  );

  const deleteTransaction = useCallback(
    async (txId: string) => {
      if (!uid) return;
      const target = transactions.find((t) => t.id === txId);
      if (target) {
        setTransactions((prev) => prev.filter((t) => t.id !== txId));
        setSummary((prev) => ({
          ...prev,
          totalIncome:
            target.type === "income"
              ? Math.max(0, prev.totalIncome - target.amount)
              : prev.totalIncome,
          totalExpense:
            target.type === "expense"
              ? Math.max(0, prev.totalExpense - target.amount)
              : prev.totalExpense,
        }));
      }

      const monthRef = doc(db, "users", uid, "months", monthKey);
      const txRef = doc(
        db,
        "users",
        uid,
        "months",
        monthKey,
        "transactions",
        txId
      );

      await runTransaction(db, async (transaction) => {
        const [monthSnap, txSnap] = await Promise.all([
          transaction.get(monthRef),
          transaction.get(txRef),
        ]);
        if (!txSnap.exists()) return;
        const oldData = txSnap.data();
        const oldType = oldData.type === "income" ? "income" : "expense";
        const oldAmount =
          typeof oldData.amount === "number" ? oldData.amount : 0;

        if (monthSnap.exists()) {
          const current = monthSnap.data();
          const nextIncome =
            oldType === "income"
              ? Math.max(0, (current.totalIncome || 0) - oldAmount)
              : current.totalIncome || 0;
          const nextExpense =
            oldType === "expense"
              ? Math.max(0, (current.totalExpense || 0) - oldAmount)
              : current.totalExpense || 0;

          transaction.update(monthRef, {
            totalIncome: nextIncome,
            totalExpense: nextExpense,
          });
        }

        transaction.delete(txRef);
      });
    },
    [uid, monthKey, transactions]
  );

  const setMonthBudget = useCallback(
    async (budgetLimit: number) => {
      if (!uid || !Number.isFinite(budgetLimit) || budgetLimit <= 0) return;
      const cleanBudget = Math.round(budgetLimit);
      setSummary((prev) => ({ ...prev, budgetLimit: cleanBudget }));

      const monthRef = doc(db, "users", uid, "months", monthKey);
      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(monthRef);
        const current = snap.exists() ? snap.data() : {};
        transaction.set(
          monthRef,
          {
            budgetLimit: cleanBudget,
            totalIncome:
              typeof current.totalIncome === "number" ? current.totalIncome : 0,
            totalExpense:
              typeof current.totalExpense === "number"
                ? current.totalExpense
                : 0,
            ...(current.categoryBudgets
              ? { categoryBudgets: current.categoryBudgets }
              : {}),
          },
          { merge: true }
        );
      });
    },
    [uid, monthKey]
  );

  const setCategoryBudget = useCallback(
    async (category: string, limit: number) => {
      if (!uid) return;
      const cleanLimit = Number.isFinite(limit) && limit > 0 ? Math.round(limit) : 0;

      setSummary((prev) => {
        const nextMap = { ...prev.categoryBudgets };
        if (cleanLimit > 0) nextMap[category] = cleanLimit;
        else delete nextMap[category];
        return { ...prev, categoryBudgets: nextMap };
      });

      const monthRef = doc(db, "users", uid, "months", monthKey);
      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(monthRef);
        const current = snap.exists() ? snap.data() : {};
        const nextMap = {
          ...(current.categoryBudgets &&
          typeof current.categoryBudgets === "object"
            ? (current.categoryBudgets as Record<string, number>)
            : {}),
        };
        if (cleanLimit > 0) nextMap[category] = cleanLimit;
        else delete nextMap[category];

        transaction.set(
          monthRef,
          {
            budgetLimit:
              typeof current.budgetLimit === "number" &&
              current.budgetLimit > 0
                ? current.budgetLimit
                : defaultMonthlyBudget,
            totalIncome:
              typeof current.totalIncome === "number" ? current.totalIncome : 0,
            totalExpense:
              typeof current.totalExpense === "number"
                ? current.totalExpense
                : 0,
            categoryBudgets: nextMap,
          },
          { merge: true }
        );
      });
    },
    [uid, monthKey, defaultMonthlyBudget]
  );

  return {
    transactions: visibleTransactions,
    summary: visibleSummary,
    loading,
    error,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    setMonthBudget,
    setCategoryBudget,
  };
}
