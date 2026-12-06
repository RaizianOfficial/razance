"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db, googleProvider } from "@/lib/firebase";
import {
  DEFAULT_MONTHLY_BUDGET,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from "@/lib/constants";
import type { TransactionType, UserProfile } from "@/types/finance";

interface AuthContextValue {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateDefaultBudget: (amount: number) => Promise<void>;
  addCustomCategory: (type: TransactionType, name: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function sanitizeCategoryList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim().slice(0, 40));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setUserProfile(null);
        setLoading(false);
        return;
      }

      try {
        const userRef = doc(db, "users", firebaseUser.uid);
        const snap = await getDoc(userRef);

        if (snap.exists()) {
          const data = snap.data();
          const profile: UserProfile = {
            name: firebaseUser.displayName || data.name || "User",
            email: firebaseUser.email || data.email || "",
            photoURL: firebaseUser.photoURL || data.photoURL || "",
            defaultMonthlyBudget:
              typeof data.defaultMonthlyBudget === "number" &&
                data.defaultMonthlyBudget > 0
                ? data.defaultMonthlyBudget
                : DEFAULT_MONTHLY_BUDGET,
            customExpenseCategories: sanitizeCategoryList(
              data.customExpenseCategories
            ),
            customIncomeCategories: sanitizeCategoryList(
              data.customIncomeCategories
            ),
          };
          setUserProfile(profile);
          await setDoc(
            userRef,
            {
              name: profile.name,
              email: profile.email,
              photoURL: profile.photoURL,
            },
            { merge: true }
          );
        } else {
          const newProfile: UserProfile = {
            name: firebaseUser.displayName || "User",
            email: firebaseUser.email || "",
            photoURL: firebaseUser.photoURL || "",
            defaultMonthlyBudget: DEFAULT_MONTHLY_BUDGET,
            customExpenseCategories: [],
            customIncomeCategories: [],
          };
          await setDoc(userRef, newProfile);
          setUserProfile(newProfile);
        }
      } catch (err) {
        console.error("Failed to sync user profile:", err);
        setUserProfile({
          name: firebaseUser.displayName || "User",
          email: firebaseUser.email || "",
          photoURL: firebaseUser.photoURL || "",
          defaultMonthlyBudget: DEFAULT_MONTHLY_BUDGET,
          customExpenseCategories: [],
          customIncomeCategories: [],
        });
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const updateDefaultBudget = useCallback(
    async (amount: number) => {
      if (!user || !Number.isFinite(amount) || amount <= 0) return;
      const cleanAmount = Math.round(amount);
      setUserProfile((prev) =>
        prev ? { ...prev, defaultMonthlyBudget: cleanAmount } : prev
      );
      const userRef = doc(db, "users", user.uid);
      await setDoc(
        userRef,
        { defaultMonthlyBudget: cleanAmount },
        { merge: true }
      );
    },
    [user]
  );

  const addCustomCategory = useCallback(
    async (type: TransactionType, rawName: string) => {
      if (!user) return;
      const cleanName = rawName.trim().slice(0, 40);
      if (!cleanName) return;

      const defaults: readonly string[] =
        type === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
      if (defaults.some((c) => c.toLowerCase() === cleanName.toLowerCase())) {
        return;
      }

      const field =
        type === "expense"
          ? "customExpenseCategories"
          : "customIncomeCategories";

      const existing =
        (type === "expense"
          ? userProfile?.customExpenseCategories
          : userProfile?.customIncomeCategories) ?? [];

      if (existing.some((c) => c.toLowerCase() === cleanName.toLowerCase())) {
        return;
      }

      const updated = [...existing, cleanName].slice(0, 30);

      setUserProfile((prev) =>
        prev ? { ...prev, [field]: updated } : prev
      );

      const userRef = doc(db, "users", user.uid);
      await setDoc(userRef, { [field]: updated }, { merge: true });
    },
    [user, userProfile]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        signInWithGoogle,
        logout,
        updateDefaultBudget,
        addCustomCategory,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
