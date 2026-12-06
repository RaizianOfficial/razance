import React from "react";
import {
  Utensils,
  Car,
  Laptop,
  BookOpen,
  Briefcase,
  ShoppingBag,
  Receipt,
  CircleDot,
  ArrowDownLeft,
  RotateCcw,
  Wallet,
  Tag,
} from "lucide-react";
import type { TransactionCategory } from "@/types/finance";

interface CategoryIconProps {
  category: TransactionCategory;
  className?: string;
}

export function CategoryIcon({
  category,
  className = "w-4 h-4",
}: CategoryIconProps) {
  switch (category) {
    case "Food & Dining":
      return <Utensils className={className} strokeWidth={1.75} />;
    case "Travel & Fuel":
      return <Car className={className} strokeWidth={1.75} />;
    case "Tech & Gear":
      return <Laptop className={className} strokeWidth={1.75} />;
    case "Studies":
      return <BookOpen className={className} strokeWidth={1.75} />;
    case "Business":
      return <Briefcase className={className} strokeWidth={1.75} />;
    case "Shopping":
      return <ShoppingBag className={className} strokeWidth={1.75} />;
    case "Bills":
      return <Receipt className={className} strokeWidth={1.75} />;
    case "Client Work":
      return <ArrowDownLeft className={className} strokeWidth={1.75} />;
    case "Allowance":
      return <Wallet className={className} strokeWidth={1.75} />;
    case "Refund":
      return <RotateCcw className={className} strokeWidth={1.75} />;
    case "Other":
      return <CircleDot className={className} strokeWidth={1.75} />;
    default:
      return <Tag className={className} strokeWidth={1.75} />;
  }
}
