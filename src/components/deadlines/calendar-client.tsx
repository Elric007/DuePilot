"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/ui/status-pill";

export interface CalendarDeadlineItem {
  id: string;
  title: string;
  type: string;
  status: string;
  dueDate: string;
}

export function CalendarClient({ deadlines }: { deadlines: CalendarDeadlineItem[] }) {
  const [currentMonth, setCurrentMonth] = React.useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [typeFilter, setTypeFilter] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const filtered = deadlines.filter((d) => {
    if (typeFilter && d.type !== typeFilter) return false;
    if (statusFilter && d.status !== statusFilter) return false;
    return true;
  });

  const deadlinesByDay = new Map<number, CalendarDeadlineItem[]>();
  for (const dl of filtered) {
    const d = new Date(dl.dueDate);
    if (d.getUTCFullYear() === year && d.getUTCMonth() === month) {
      const day = d.getUTCDate();
      const existing = deadlinesByDay.get(day) ?? [];
      existing.push(dl);
      deadlinesByDay.set(day, existing);
    }
  }

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const monthTitle = currentMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#141A15]">Calendar</h1>
          <p className="text-sm text-[#5C655E] mt-0.5">
            Monthly view of upcoming, overdue, and completed deadlines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-8 rounded-lg border border-[#E5E7E2] bg-white px-2.5 text-xs text-[#141A15]"
          >
            <option value="">All categories</option>
            <option value="EXPIRATION">Expiration</option>
            <option value="RENEWAL">Renewal</option>
            <option value="CANCELLATION_NOTICE">Notice</option>
            <option value="PAYMENT">Payment</option>
            <option value="WARRANTY">Warranty</option>
            <option value="CUSTOM">Custom</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 rounded-lg border border-[#E5E7E2] bg-white px-2.5 text-xs text-[#141A15]"
          >
            <option value="">All statuses</option>
            <option value="UPCOMING">Upcoming</option>
            <option value="OVERDUE">Overdue</option>
            <option value="COMPLETED">Completed</option>
          </select>

          <div className="flex items-center gap-1 rounded-lg border border-[#E5E7E2] bg-white p-0.5">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0"
              onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-2 text-xs font-medium text-[#141A15] min-w-[110px] text-center">
              {monthTitle}
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0"
              onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Monthly Grid */}
      <div className="rounded-xl border border-[#E5E7E2] bg-white overflow-hidden">
        <div className="grid grid-cols-7 border-b border-[#E5E7E2] bg-[#F7F8F5] text-[11px] font-medium text-[#5C655E]">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="py-2 px-3 text-center">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-[#E5E7E2]">
          {cells.map((day, idx) => {
            const items = day ? deadlinesByDay.get(day) ?? [] : [];
            return (
              <div
                key={idx}
                className={`min-h-[104px] p-2 ${day ? "bg-white" : "bg-[#F7F8F5]/60"}`}
              >
                {day && (
                  <>
                    <div className="text-xs font-medium text-[#5C655E] tabular-nums mb-1.5">
                      {day}
                    </div>
                    <div className="space-y-1">
                      {items.slice(0, 3).map((dl) => {
                        const isNotice =
                          dl.type === "CANCELLATION_NOTICE" || dl.type === "EXPIRATION";
                        return (
                          <Link
                            key={dl.id}
                            href="/deadlines"
                            className={`block truncate rounded px-1.5 py-0.5 text-[10px] font-medium ${
                              dl.status === "OVERDUE"
                                ? "bg-[#FEE2E2] text-[#991B1B]"
                                : isNotice
                                ? "bg-[#FEF3E2] text-[#9A4D10]"
                                : "bg-[#E6F0E8] text-[#1F4529]"
                            }`}
                            title={dl.title}
                          >
                            {dl.title}
                          </Link>
                        );
                      })}
                      {items.length > 3 && (
                        <div className="text-[10px] text-[#7C857E] px-1">
                          +{items.length - 3} more
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Upcoming in Month List */}
      <div className="rounded-xl border border-[#E5E7E2] bg-white p-5">
        <h2 className="text-sm font-semibold text-[#141A15] mb-3">
          Deadlines in {monthTitle}
        </h2>
        {Array.from(deadlinesByDay.values()).flat().length === 0 ? (
          <p className="text-xs text-[#7C857E]">No deadlines scheduled this month.</p>
        ) : (
          <div className="divide-y divide-[#E5E7E2]">
            {Array.from(deadlinesByDay.values())
              .flat()
              .map((dl) => (
                <div key={dl.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <p className="font-medium text-[#141A15]">{dl.title}</p>
                    <p className="text-[11px] text-[#7C857E]">
                      {dl.type.replaceAll("_", " ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="tabular-nums text-[#5C655E]">
                      {new Date(dl.dueDate).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                      })}
                    </span>
                    <StatusPill
                      tone={
                        dl.status === "COMPLETED"
                          ? "sage"
                          : dl.status === "OVERDUE"
                          ? "danger"
                          : "amber"
                      }
                    >
                      {dl.status.toLowerCase()}
                    </StatusPill>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
