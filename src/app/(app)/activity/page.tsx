import { Activity } from "lucide-react";
import { getActiveWorkspaceContext } from "@/lib/workspace-context";
import { listWorkspaceActivity } from "@/services/activity.service";

export default async function ActivityPage() {
  const { activeWorkspace } = await getActiveWorkspaceContext();
  const logs = await listWorkspaceActivity(activeWorkspace.id, 30);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#141A15]">Activity</h1>
        <p className="text-sm text-[#5C655E] mt-0.5">
          Audit trail for {activeWorkspace.name}.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E7E2] bg-white divide-y divide-[#E5E7E2]">
        {logs.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#7C857E]">
            No activity recorded yet.
          </div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E5E7E2] bg-[#F7F8F5] text-[#5C655E]">
                  <Activity className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#141A15]">
                    {log.action.replaceAll("_", " ")}
                  </p>
                  <p className="text-[11px] text-[#7C857E]">
                    {log.actor?.name ?? "System"} · {log.entityType}
                  </p>
                </div>
              </div>
              <span className="text-[11px] text-[#7C857E] tabular-nums shrink-0">
                {log.createdAt.toLocaleString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
