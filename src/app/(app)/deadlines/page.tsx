import { getActiveWorkspaceContext } from "@/lib/workspace-context";
import { listDeadlines } from "@/services/deadline.service";
import { DeadlinesClient } from "@/components/deadlines/deadlines-client";

export default async function DeadlinesPage() {
  const { user, activeWorkspace } = await getActiveWorkspaceContext();
  const deadlines = await listDeadlines(user.id, activeWorkspace.id);

  return (
    <DeadlinesClient
      workspaceId={activeWorkspace.id}
      deadlines={deadlines.map((d) => ({
        id: d.id,
        title: d.title,
        description: d.description,
        type: d.type,
        status: d.status,
        dueDate: d.dueDate.toISOString(),
        document: d.document ? { id: d.document.id, title: d.document.title } : null,
        assignedTo: d.assignedTo
          ? { id: d.assignedTo.id, name: d.assignedTo.name }
          : null,
        reminders: d.reminders.map((r) => ({
          id: r.id,
          daysBefore: r.daysBefore,
          status: r.status,
        })),
      }))}
    />
  );
}
