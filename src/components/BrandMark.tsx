import React from "react";

interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Abstract circular + Swiss-grid geometric brand mark (no letterforms).
 */
export function BrandMark({ size = 28, className = "" }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="7"
        fill="#FFFFFF"
        stroke="#0A0A0A"
        strokeWidth="1.5"
      />
      <line x1="16" y1="1" x2="16" y2="31" stroke="#E5E5E5" strokeWidth="1" />
      <line x1="1" y1="16" x2="31" y2="16" stroke="#E5E5E5" strokeWidth="1" />
      <circle
        cx="16"
        cy="16"
        r="8.5"
        stroke="#0A0A0A"
        strokeWidth="1.75"
      />
      <circle cx="16" cy="16" r="3" fill="#0A0A0A" />
      <rect x="22" y="5" width="3" height="3" rx="0.75" fill="#0A0A0A" />
    </svg>
  );
}
