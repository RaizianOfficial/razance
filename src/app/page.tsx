"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { BrandMark } from "@/components/BrandMark";

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (user) {
      router.replace("/dashboard");
    } else {
      router.replace("/login");
    }
  }, [user, loading, router]);

  return (
    <main className="min-h-screen bg-swiss-grid flex flex-col items-center justify-center p-6">
      <div className="flex flex-col items-center gap-3 animate-pulse">
        <BrandMark size={36} />
        <p className="text-xs font-medium tracking-widest uppercase text-[#737373]">
          RAZANCE Tracker
        </p>
      </div>
    </main>
  );
}
