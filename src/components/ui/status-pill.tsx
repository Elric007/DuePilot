import * as React from "react";
import { cn } from "@/lib/utils";

export type StatusTone = "sage" | "amber" | "neutral" | "danger";

interface StatusPillProps {
  children: React.ReactNode;
  tone?: StatusTone;
  className?: string;
}

export function StatusPill({ children, tone = "neutral", className }: StatusPillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums whitespace-nowrap",
        {
          "bg-[#E6F0E8] text-[#1F4529]": tone === "sage",
          "bg-[#FEF3E2] text-[#9A4D10]": tone === "amber",
          "bg-[#EEF2EC] text-[#5C655E]": tone === "neutral",
          "bg-[#FEE2E2] text-[#991B1B]": tone === "danger",
        },
        className
      )}
    >
      {children}
    </span>
  );
}
