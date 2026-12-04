import { Calendar } from "lucide-react";
import { getActiveWorkspaceContext } from "@/lib/workspace-context";

export default async function CalendarPage() {
  const { activeWorkspace } = await getActiveWorkspaceContext();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#141A15]">Calendar</h1>
        <p className="text-sm text-[#5C655E] mt-0.5">
          Monthly deadline schedule for {activeWorkspace.name}.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E7E2] bg-white p-12 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5E7E2] bg-[#F7F8F5] text-[#5C655E] mb-3">
          <Calendar className="h-5 w-5" />
        </div>
        <h2 className="text-sm font-semibold text-[#141A15]">
          Monthly Deadline Calendar (Phase 4)
        </h2>
        <p className="mt-1 text-xs text-[#5C655E] max-w-md mx-auto">
          Interactive monthly calendar with category and status filters will be implemented in Phase
          4.
        </p>
      </div>
    </div>
  );
}
