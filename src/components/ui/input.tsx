import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        className={cn(
          "flex h-9 w-full rounded-lg border border-[#E5E7E2] bg-white px-3 py-1.5 text-sm text-[#141A15] placeholder:text-[#7C857E] transition-colors focus-visible:outline-none focus-visible:border-[#1F4529] focus-visible:ring-2 focus-visible:ring-[#1F4529]/15 disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";
