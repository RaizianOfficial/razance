import React from "react";

interface BrandMarkProps {
  size?: number;
  className?: string;
}

export function BrandMark({ size = 28, className = "" }: BrandMarkProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo-svgs/expense-tracker-logo.svg"
      alt="RAZANCE Tracker logo"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`rounded-[24%] object-cover shrink-0 shadow-xs border border-[#E5E5E5] ${className}`}
    />
  );
}
