"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { formatINR } from "@/lib/format";
import { playExpenseSound, playIncomeSound } from "@/lib/soundEffects";
import type { TransactionType } from "@/types/finance";

export interface FeedbackPayload {
  type: TransactionType;
  amount: number;
}

interface TransactionFeedbackOverlayProps {
  feedback: FeedbackPayload | null;
  onComplete: () => void;
}

export function TransactionFeedbackOverlay({
  feedback,
  onComplete,
}: TransactionFeedbackOverlayProps) {
  useEffect(() => {
    if (!feedback) return;

    // Stage 3 trigger at 650ms: sound + haptic vibration
    const sensoryTimer = window.setTimeout(() => {
      if (feedback.type === "income") {
        playIncomeSound();
      } else {
        playExpenseSound();
      }

      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        try {
          if (feedback.type === "income") {
            navigator.vibrate([30, 50, 65]);
          } else {
            navigator.vibrate([45]);
          }
        } catch {
          // Ignore unsupported vibrate errors
        }
      }
    }, 650);

    // Auto-dismiss at 1250ms
    const dismissTimer = window.setTimeout(() => {
      onComplete();
    }, 1250);

    return () => {
      window.clearTimeout(sensoryTimer);
      window.clearTimeout(dismissTimer);
    };
  }, [feedback, onComplete]);

  const isIncome = feedback?.type === "income";
  const ringStroke = isIncome ? "#FFFFFF" : "#EF4444";

  return (
    <AnimatePresence>
      {feedback && (
        <motion.div
          key="tx-feedback-overlay"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.22, ease: "easeOut" } }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden pointer-events-auto select-none"
          role="status"
          aria-live="assertive"
        >
          {/* Stage 1 (0ms - 300ms): Expanding Circle Background */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{
              duration: 0.3,
              ease: [0.16, 1, 0.3, 1],
            }}
            style={{
              width: "150vmax",
              height: "150vmax",
              backgroundColor: isIncome ? "#16A34A" : "#0A0A0A",
            }}
            className="absolute rounded-full"
          />

          {/* Foreground Centered Choreography */}
          <div className="relative z-10 flex flex-col items-center text-center px-6">
            {/* 72px Minimalist SVG Ring + Checkmark */}
            <div className="w-[72px] h-[72px] flex items-center justify-center">
              <svg
                width="72"
                height="72"
                viewBox="0 0 72 72"
                fill="none"
                aria-hidden="true"
              >
                {/* Faint track ring */}
                <circle
                  cx="36"
                  cy="36"
                  r="31"
                  stroke={isIncome ? "rgba(255,255,255,0.22)" : "rgba(239,68,68,0.22)"}
                  strokeWidth="3.5"
                />

                {/* Stage 2 (300ms - 650ms): 1-Round Clockwise Ring Sweep */}
                <motion.circle
                  cx="36"
                  cy="36"
                  r="31"
                  stroke={ringStroke}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  transform="rotate(-90 36 36)"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{
                    delay: 0.3,
                    duration: 0.35,
                    ease: "easeInOut",
                  }}
                />

                {/* Stage 3 (650ms+): Animated Checkmark */}
                <motion.path
                  d="M23 37.5L31.5 46L49 27.5"
                  stroke={ringStroke}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{
                    delay: 0.65,
                    duration: 0.24,
                    ease: "easeOut",
                  }}
                />
              </svg>
            </div>

            {/* Stage 3 (650ms+): Formatted Amount & Status Label */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: 0.65,
                duration: 0.26,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="mt-5"
            >
              <p className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white tabular-nums">
                {isIncome ? "+ " : "- "}
                {formatINR(feedback.amount, { absolute: true })}
              </p>
              <p className="mt-1.5 text-xs font-semibold uppercase tracking-widest text-white/80">
                {isIncome ? "Income Recorded" : "Expense Logged"}
              </p>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
