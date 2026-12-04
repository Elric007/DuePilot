"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ProfileSettingsFormProps {
  initialName: string;
  email: string;
  initialTimezone: string;
}

export function ProfileSettingsForm({
  initialName,
  email,
  initialTimezone,
}: ProfileSettingsFormProps) {
  const router = useRouter();
  const [name, setName] = React.useState(initialName);
  const [timezone, setTimezone] = React.useState(initialTimezone);
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSaving(true);

    try {
      const res = await fetch("/api/v1/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, timezone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data?.error?.message ?? "Failed to update profile." });
        setSaving(false);
        return;
      }
      setMessage({ type: "ok", text: "Profile updated." });
      setSaving(false);
      router.refresh();
    } catch {
      setMessage({ type: "err", text: "Network error updating profile." });
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {message && (
        <div
          className={`rounded-lg border px-3 py-2 text-xs ${
            message.type === "ok"
              ? "border-[#CFE2D3] bg-[#E6F0E8] text-[#1F4529]"
              : "border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="space-y-1.5">
        <label className="block text-xs font-medium text-[#141A15]">Full name</label>
        <Input
          required
          minLength={2}
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-medium text-[#141A15]">Email address</label>
        <Input disabled value={email} />
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-medium text-[#141A15]">Timezone (IANA)</label>
        <Input
          required
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          placeholder="America/Los_Angeles"
        />
      </div>

      <Button type="submit" disabled={saving}>
        {saving ? "Saving..." : "Save profile"}
      </Button>
    </form>
  );
}
