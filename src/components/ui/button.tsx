import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4529]/30",
          {
            "bg-[#1F4529] text-white hover:bg-[#17351F] shadow-xs": variant === "primary",
            "bg-white text-[#141A15] border border-[#E5E7E2] hover:bg-[#F3F5F1]":
              variant === "secondary",
            "text-[#5C655E] hover:text-[#141A15] hover:bg-[#EEF2EC]": variant === "ghost",
            "bg-[#B91C1C] text-white hover:bg-[#991B1B]": variant === "danger",
          },
          {
            "h-8 px-3 text-xs": size === "sm",
            "h-9 px-4 text-sm": size === "md",
            "h-10 px-5 text-sm": size === "lg",
          },
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
