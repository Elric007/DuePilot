"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Building2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function OnboardingForm({ userName }: { userName: string }) {
  const router = useRouter();
  const [type, setType] = React.useState<"PERSONAL" | "BUSINESS">("PERSONAL");
  const [name, setName] = React.useState(`${userName.split(" ")[0]}'s Workspace`);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/v1/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, type }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Failed to create workspace.");
        setLoading(false);
        return;
      }

      await fetch("/api/v1/workspaces/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId: data.workspace.id }),
      });
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Unable to create workspace. Please try again.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            setType("PERSONAL");
            setName("Personal workspace");
          }}
          className={cn(
            "flex flex-col items-start rounded-xl border p-4 text-left transition-colors cursor-pointer",
            type === "PERSONAL"
              ? "border-[#1F4529] bg-[#E6F0E8]/50"
              : "border-[#E5E7E2] bg-white hover:bg-[#F7F8F5]"
          )}
        >
          <User className="h-5 w-5 text-[#1F4529] mb-2" />
          <span className="text-sm font-semibold text-[#141A15]">Personal</span>
          <span className="mt-0.5 text-xs text-[#5C655E]">
            Insurance, warranties, leases
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setType("BUSINESS");
            setName("Business workspace");
          }}
          className={cn(
            "flex flex-col items-start rounded-xl border p-4 text-left transition-colors cursor-pointer",
            type === "BUSINESS"
              ? "border-[#1F4529] bg-[#E6F0E8]/50"
              : "border-[#E5E7E2] bg-white hover:bg-[#F7F8F5]"
          )}
        >
          <Building2 className="h-5 w-5 text-[#1F4529] mb-2" />
          <span className="text-sm font-semibold text-[#141A15]">Business</span>
          <span className="mt-0.5 text-xs text-[#5C655E]">
            Contracts, compliance, team
          </span>
        </button>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="workspace-name" className="block text-xs font-medium text-[#141A15]">
          Workspace name
        </label>
        <Input
          id="workspace-name"
          required
          minLength={2}
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "Setting up workspace..." : "Continue to dashboard"}
      </Button>
    </form>
  );
}
