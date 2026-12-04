"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Check,
  Clock,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusPill } from "@/components/ui/status-pill";

export interface DeadlineListItem {
  id: string;
  title: string;
  description: string | null;
  type: string;
  status: string;
  dueDate: string;
  document: { id: string; title: string } | null;
  assignedTo: { id: string; name: string } | null;
  reminders: { id: string; daysBefore: number; status: string }[];
}

interface DeadlinesClientProps {
  workspaceId: string;
  deadlines: DeadlineListItem[];
}

const DEADLINE_TYPES = [
  "EXPIRATION",
  "RENEWAL",
  "CANCELLATION_NOTICE",
  "PAYMENT",
  "WARRANTY",
  "CUSTOM",
] as const;

const PRESET_DAYS = [90, 60, 30, 7, 1] as const;

export function DeadlinesClient({ workspaceId, deadlines }: DeadlinesClientProps) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState("");
  const [query, setQuery] = React.useState("");

  // Create modal
  const [createOpen, setCreateOpen] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [type, setType] = React.useState<string>("CUSTOM");
  const [dueDate, setDueDate] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [selectedDays, setSelectedDays] = React.useState<number[]>([30, 7, 1]);
  const [customDay, setCustomDay] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Postpone modal
  const [postponeTarget, setPostponeTarget] = React.useState<DeadlineListItem | null>(null);
  const [postponeDate, setPostponeDate] = React.useState("");
  const [postponeReason, setPostponeReason] = React.useState("");

  const filtered = deadlines.filter((d) => {
    if (statusFilter && d.status !== statusFilter) return false;
    if (typeFilter && d.type !== typeFilter) return false;
    if (
      query.trim() &&
      !d.title.toLowerCase().includes(query.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  function togglePresetDay(day: number) {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  }

  function addCustomDay() {
    const n = Number(customDay);
    if (Number.isInteger(n) && n >= 0 && n <= 365 && !selectedDays.includes(n)) {
      setSelectedDays((prev) => [...prev, n]);
      setCustomDay("");
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/workspaces/${workspaceId}/deadlines`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          type,
          dueDate,
          description: description.trim() || null,
          reminderDays: selectedDays,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Failed to create deadline.");
        setSaving(false);
        return;
      }
      setCreateOpen(false);
      setTitle("");
      setDueDate("");
      setDescription("");
      setSaving(false);
      router.refresh();
    } catch {
      setError("Network error creating deadline.");
      setSaving(false);
    }
  }

  async function handleComplete(id: string) {
    await fetch(`/api/v1/workspaces/${workspaceId}/deadlines/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "COMPLETE" }),
    });
    router.refresh();
  }

  async function handlePostpone(e: React.FormEvent) {
    e.preventDefault();
    if (!postponeTarget) return;
    await fetch(
      `/api/v1/workspaces/${workspaceId}/deadlines/${postponeTarget.id}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "POSTPONE",
          dueDate: postponeDate,
          postponeReason: postponeReason.trim() || undefined,
        }),
      }
    );
    setPostponeTarget(null);
    setPostponeDate("");
    setPostponeReason("");
    router.refresh();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this deadline and its scheduled reminders?")) return;
    await fetch(`/api/v1/workspaces/${workspaceId}/deadlines/${id}`, {
      method: "DELETE",
    });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#141A15]">
            Deadlines
          </h1>
          <p className="text-sm text-[#5C655E] mt-0.5">
            Track expirations, renewals, notice periods, and scheduled reminders.
          </p>
        </div>

        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          Add deadline
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7C857E]" />
          <input
            type="search"
            placeholder="Filter deadlines..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-9 w-full rounded-lg border border-[#E5E7E2] bg-white pl-9 pr-3 text-xs text-[#141A15] placeholder:text-[#7C857E] focus:outline-none focus:border-[#1F4529]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-[#E5E7E2] bg-white px-3 text-xs text-[#141A15]"
        >
          <option value="">All statuses</option>
          <option value="UPCOMING">Upcoming</option>
          <option value="OVERDUE">Overdue</option>
          <option value="COMPLETED">Completed</option>
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-9 rounded-lg border border-[#E5E7E2] bg-white px-3 text-xs text-[#141A15]"
        >
          <option value="">All types</option>
          {DEADLINE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replaceAll("_", " ")}
            </option>
          ))}
        </select>
      </div>

      {/* Deadlines Table */}
      <div className="rounded-xl border border-[#E5E7E2] bg-white overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Calendar className="mx-auto h-7 w-7 text-[#7C857E] mb-2" />
            <p className="text-sm font-medium text-[#141A15]">No deadlines found</p>
            <p className="text-xs text-[#7C857E] mt-1">
              Create a deadline manually or approve an AI document extraction.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7E2] bg-[#F7F8F5] text-[11px] font-medium text-[#5C655E]">
                  <th className="py-2.5 px-4">Deadline</th>
                  <th className="py-2.5 px-4">Type</th>
                  <th className="py-2.5 px-4">Due date</th>
                  <th className="py-2.5 px-4">Reminders</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7E2] text-xs">
                {filtered.map((dl) => {
                  const dateLabel = new Date(dl.dueDate).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  });
                  const pendingReminders = dl.reminders.filter(
                    (r) => r.status === "PENDING"
                  ).length;

                  return (
                    <tr key={dl.id} className="hover:bg-[#F7F8F5]/70">
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#141A15]">{dl.title}</p>
                        <div className="flex items-center gap-2 text-[11px] text-[#7C857E]">
                          {dl.document && (
                            <Link
                              href={`/documents/${dl.document.id}`}
                              className="hover:underline text-[#1F4529]"
                            >
                              {dl.document.title}
                            </Link>
                          )}
                          {dl.assignedTo && <span>· {dl.assignedTo.name}</span>}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#5C655E]">
                        {dl.type.replaceAll("_", " ")}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-[#141A15]">
                        {dateLabel}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-[#5C655E]">
                        {pendingReminders} scheduled
                      </td>
                      <td className="py-3 px-4">
                        {dl.status === "COMPLETED" ? (
                          <StatusPill tone="sage">Completed</StatusPill>
                        ) : dl.status === "OVERDUE" ? (
                          <StatusPill tone="danger">Overdue</StatusPill>
                        ) : (
                          <StatusPill tone="amber">Upcoming</StatusPill>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        {dl.status !== "COMPLETED" && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleComplete(dl.id)}
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E5E7E2] bg-white px-2 text-[11px] font-medium text-[#1F4529] hover:bg-[#E6F0E8] cursor-pointer"
                            >
                              <Check className="h-3 w-3" />
                              Complete
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPostponeTarget(dl);
                                setPostponeDate(dl.dueDate.slice(0, 10));
                              }}
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E5E7E2] bg-white px-2 text-[11px] font-medium text-[#5C655E] hover:bg-[#F3F5F1] cursor-pointer"
                            >
                              <Clock className="h-3 w-3" />
                              Postpone
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(dl.id)}
                          className="inline-flex h-7 items-center rounded-md border border-[#E5E7E2] bg-white px-2 text-[11px] text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                          aria-label="Delete deadline"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Deadline Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#E5E7E2] bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-[#141A15]">Add deadline</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-md p-1 text-[#7C857E] hover:bg-[#F3F5F1]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#141A15]">Title</label>
                <Input
                  required
                  placeholder="e.g. Commercial Liability Renewal"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#141A15]">Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[#E5E7E2] bg-white px-3 text-xs text-[#141A15]"
                  >
                    {DEADLINE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#141A15]">Due date</label>
                  <Input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#141A15]">
                  Reminder schedule (days before)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_DAYS.map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => togglePresetDay(day)}
                      className={`rounded-full px-2.5 py-1 text-xs font-medium border cursor-pointer ${
                        selectedDays.includes(day)
                          ? "border-[#1F4529] bg-[#E6F0E8] text-[#1F4529]"
                          : "border-[#E5E7E2] bg-white text-[#5C655E]"
                      }`}
                    >
                      {day}d
                    </button>
                  ))}
                  {selectedDays
                    .filter((d) => !(PRESET_DAYS as readonly number[]).includes(d))
                    .map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => togglePresetDay(d)}
                        className="rounded-full px-2.5 py-1 text-xs font-medium border border-[#1F4529] bg-[#E6F0E8] text-[#1F4529] cursor-pointer"
                      >
                        {d}d ×
                      </button>
                    ))}
                </div>
                <div className="flex gap-2 pt-1">
                  <Input
                    type="number"
                    min={0}
                    max={365}
                    placeholder="Custom days"
                    value={customDay}
                    onChange={(e) => setCustomDay(e.target.value)}
                    className="h-8 text-xs"
                  />
                  <Button type="button" variant="secondary" size="sm" onClick={addCustomDay}>
                    Add
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#141A15]">
                  Notes (optional)
                </label>
                <Input
                  placeholder="Optional action notes"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setCreateOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Create deadline"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Postpone Modal */}
      {postponeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-sm rounded-xl border border-[#E5E7E2] bg-white p-6 shadow-lg">
            <h2 className="text-base font-semibold text-[#141A15] mb-1">
              Postpone deadline
            </h2>
            <p className="text-xs text-[#5C655E] mb-4">{postponeTarget.title}</p>
            <form onSubmit={handlePostpone} className="space-y-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#141A15]">
                  New due date
                </label>
                <Input
                  type="date"
                  required
                  value={postponeDate}
                  onChange={(e) => setPostponeDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#141A15]">
                  Reason (optional)
                </label>
                <Input
                  placeholder="e.g. Extended by vendor"
                  value={postponeReason}
                  onChange={(e) => setPostponeReason(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setPostponeTarget(null)}
                >
                  Cancel
                </Button>
                <Button type="submit">Save new date</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
