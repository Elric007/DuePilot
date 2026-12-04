import { CalendarCheck2 } from "lucide-react";
import { getActiveWorkspaceContext } from "@/lib/workspace-context";

export default async function DeadlinesPage() {
  const { activeWorkspace } = await getActiveWorkspaceContext();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#141A15]">Deadlines</h1>
        <p className="text-sm text-[#5C655E] mt-0.5">
          Actionable deadlines for {activeWorkspace.name}.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E7E2] bg-white p-12 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5E7E2] bg-[#F7F8F5] text-[#5C655E] mb-3">
          <CalendarCheck2 className="h-5 w-5" />
        </div>
        <h2 className="text-sm font-semibold text-[#141A15]">
          Deadline &amp; Reminder Engine (Phase 4)
        </h2>
        <p className="mt-1 text-xs text-[#5C655E] max-w-md mx-auto">
          Deterministic deadline management, completion/postpone workflows, and scheduled email
          reminders will be implemented in Phase 4.
        </p>
      </div>
    </div>
  );
}
