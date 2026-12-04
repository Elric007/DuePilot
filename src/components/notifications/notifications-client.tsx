"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Bell, Check, Mail } from "lucide-react";
import { StatusPill } from "@/components/ui/status-pill";

export interface NotificationItem {
  id: string;
  channel: string;
  recipient: string;
  status: string;
  errorMessage: string | null;
  readAt: string | null;
  createdAt: string;
  deadlineTitle: string | null;
}

export function NotificationsClient({
  workspaceId,
  notifications,
}: {
  workspaceId: string;
  notifications: NotificationItem[];
}) {
  const router = useRouter();

  async function markRead(id: string) {
    await fetch(
      `/api/v1/workspaces/${workspaceId}/notifications/${id}/read`,
      { method: "PATCH" }
    );
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#141A15]">
          Notifications
        </h1>
        <p className="text-sm text-[#5C655E] mt-0.5">
          In-app reminders and email delivery tracking.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E7E2] bg-white divide-y divide-[#E5E7E2]">
        {notifications.length === 0 ? (
          <div className="p-12 text-center">
            <Bell className="mx-auto h-7 w-7 text-[#7C857E] mb-2" />
            <p className="text-sm font-medium text-[#141A15]">No notifications yet</p>
            <p className="text-xs text-[#7C857E] mt-1">
              Scheduled reminders will appear here when triggered.
            </p>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`flex items-center justify-between gap-4 px-5 py-3.5 ${
                !n.readAt && n.channel === "IN_APP" ? "bg-[#F7F8F5]" : ""
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E5E7E2] bg-white text-[#5C655E]">
                  {n.channel === "EMAIL" ? (
                    <Mail className="h-3.5 w-3.5" />
                  ) : (
                    <Bell className="h-3.5 w-3.5" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#141A15] truncate">
                    {n.deadlineTitle ?? "Deadline reminder"}
                  </p>
                  <p className="text-[11px] text-[#7C857E]">
                    {n.channel} · {n.recipient}
                    {n.errorMessage ? ` · ${n.errorMessage}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <StatusPill tone={n.status === "SENT" ? "sage" : "danger"}>
                  {n.status}
                </StatusPill>
                {!n.readAt && n.channel === "IN_APP" && (
                  <button
                    type="button"
                    onClick={() => markRead(n.id)}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E5E7E2] bg-white px-2 text-[11px] font-medium text-[#141A15] hover:bg-[#F3F5F1] cursor-pointer"
                  >
                    <Check className="h-3 w-3" />
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
