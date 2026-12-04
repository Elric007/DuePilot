import * as React from "react";

export interface TimelineDeadlineItem {
  id: string;
  title: string;
  type: string;
  status: string;
  dueDate: Date | string;
}

function getMonthLabels(startDate: Date, count = 6): { key: string; label: string; start: Date }[] {
  const months: { key: string; label: string; start: Date }[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(startDate.getFullYear(), startDate.getMonth() + i, 1);
    const label = d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    months.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label,
      start: d,
    });
  }
  return months;
}

export function DeadlineTimeline({ deadlines }: { deadlines: TimelineDeadlineItem[] }) {
  const now = new Date();
  const months = getMonthLabels(now, 6);
  const windowStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const windowEnd = new Date(now.getFullYear(), now.getMonth() + 6, 1).getTime();
  const totalSpan = Math.max(windowEnd - windowStart, 1);

  const positioned = deadlines
    .map((d) => {
      const dateObj = typeof d.dueDate === "string" ? new Date(d.dueDate) : d.dueDate;
      const ts = dateObj.getTime();
      const pct = Math.min(94, Math.max(4, ((ts - windowStart) / totalSpan) * 100));
      const isContractOrNotice =
        d.type === "CANCELLATION_NOTICE" || d.type === "EXPIRATION";
      return {
        ...d,
        dateObj,
        pct,
        isContractOrNotice,
        shortDate: dateObj.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
        }),
      };
    })
    .slice(0, 6);

  return (
    <section className="rounded-xl border border-[#E5E7E2] bg-white p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="text-sm font-semibold text-[#141A15]">Deadline overview</h2>
          <p className="text-xs text-[#7C857E] mt-0.5">
            Your key deadlines over the next six months.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#5C655E]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#1F4529]" />
            Renewal / Warranty
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#B45309]" />
            Contract / Notice
          </span>
          <span className="rounded-lg border border-[#E5E7E2] bg-[#F7F8F5] px-2.5 py-1 text-xs font-medium text-[#141A15]">
            Next 6 months
          </span>
        </div>
      </div>

      {positioned.length === 0 ? (
        <div className="py-8 text-center text-xs text-[#7C857E] border-t border-dashed border-[#E5E7E2]">
          No deadlines scheduled in the next 6 months. Upload a document or add a deadline to see
          your timeline.
        </div>
      ) : (
        <div className="relative pt-14 pb-2 overflow-x-auto">
          <div className="min-w-[600px] relative">
            {/* Deadline pills above the axis */}
            <div className="relative h-12">
              {positioned.map((item, idx) => (
                <div
                  key={item.id}
                  style={{ left: `${item.pct}%` }}
                  className="absolute -translate-x-1/2 flex flex-col items-center"
                >
                  <div
                    className={`rounded-lg px-2.5 py-1 text-center shadow-2xs border ${
                      item.isContractOrNotice
                        ? "bg-[#FEF3E2] border-[#F3DEC0] text-[#9A4D10]"
                        : "bg-[#E6F0E8] border-[#CFE2D3] text-[#1F4529]"
                    }`}
                  >
                    <p className="text-[11px] font-medium whitespace-nowrap max-w-[130px] truncate">
                      {item.title}
                    </p>
                    <p className="text-[10px] opacity-80 tabular-nums">{item.shortDate}</p>
                  </div>
                  <div
                    className={`w-px ${idx % 2 === 0 ? "h-3" : "h-3"} bg-[#D4D8D0]`}
                  />
                </div>
              ))}
            </div>

            {/* Horizontal baseline */}
            <div className="relative h-px bg-[#D4D8D0] w-full my-1">
              {positioned.map((item) => (
                <span
                  key={`dot-${item.id}`}
                  style={{ left: `${item.pct}%` }}
                  className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                    item.isContractOrNotice ? "bg-[#B45309]" : "bg-[#1F4529]"
                  }`}
                />
              ))}
            </div>

            {/* Month labels */}
            <div className="grid grid-cols-6 pt-3">
              {months.map((m) => (
                <div key={m.key} className="text-[11px] text-[#7C857E] tabular-nums">
                  {m.label}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
