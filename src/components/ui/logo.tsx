import * as React from "react";
import { cn } from "@/lib/utils";

export function DuePilotLogo({ className, showWordmark = true }: { className?: string; showWordmark?: boolean }) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" fill="#1F4529" />
        <path
          d="M12 2A10 10 0 0 1 22 12H12V2Z"
          fill="#6FA37C"
        />
        <circle cx="12" cy="12" r="3.5" fill="#F3F5F1" />
      </svg>
      {showWordmark && (
        <span className="text-[16px] font-semibold tracking-tight text-[#141A15]">
          DuePilot
        </span>
      )}
    </div>
  );
}
