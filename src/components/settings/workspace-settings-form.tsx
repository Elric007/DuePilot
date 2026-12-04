"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface WorkspaceSettingsFormProps {
  workspaceId: string;
  initialName: string;
  type: "PERSONAL" | "BUSINESS";
  canEdit: boolean;
}

export function WorkspaceSettingsForm({
  workspaceId,
  initialName,
  type,
  canEdit,
}: WorkspaceSettingsFormProps) {
  const router = useRouter();
  const [name, setName] = React.useState(initialName);
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSaving(true);

    try {
      const res = await fetch(`/api/v1/workspaces/${workspaceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data?.error?.message ?? "Failed to update workspace." });
        setSaving(false);
        return;
      }
      setMessage({ type: "ok", text: "Workspace settings saved." });
      setSaving(false);
      router.refresh();
    } catch {
      setMessage({ type: "err", text: "Network error saving settings." });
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
        <label className="block text-xs font-medium text-[#141A15]">Workspace name</label>
        <Input
          required
          minLength={2}
          maxLength={80}
          disabled={!canEdit}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-medium text-[#141A15]">Workspace type</label>
        <Input disabled value={type} />
      </div>

      {canEdit && (
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save changes"}
        </Button>
      )}
    </form>
  );
}
