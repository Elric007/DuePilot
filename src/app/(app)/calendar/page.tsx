import { getActiveWorkspaceContext } from "@/lib/workspace-context";
import { listDeadlines } from "@/services/deadline.service";
import { CalendarClient } from "@/components/deadlines/calendar-client";

export default async function CalendarPage() {
  const { user, activeWorkspace } = await getActiveWorkspaceContext();
  const deadlines = await listDeadlines(user.id, activeWorkspace.id);

  return (
    <CalendarClient
      deadlines={deadlines.map((d) => ({
        id: d.id,
        title: d.title,
        type: d.type,
        status: d.status,
        dueDate: d.dueDate.toISOString(),
      }))}
    />
  );
}
