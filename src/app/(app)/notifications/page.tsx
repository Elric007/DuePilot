import { getActiveWorkspaceContext } from "@/lib/workspace-context";
import { listWorkspaceNotifications } from "@/services/reminder.service";
import { NotificationsClient } from "@/components/notifications/notifications-client";

export default async function NotificationsPage() {
  const { user, activeWorkspace } = await getActiveWorkspaceContext();
  const notifications = await listWorkspaceNotifications(user.id, activeWorkspace.id);

  return (
    <NotificationsClient
      workspaceId={activeWorkspace.id}
      notifications={notifications.map((n) => ({
        id: n.id,
        channel: n.channel,
        recipient: n.recipient,
        status: n.status,
        errorMessage: n.errorMessage,
        readAt: n.readAt ? n.readAt.toISOString() : null,
        createdAt: n.createdAt.toISOString(),
        deadlineTitle: n.reminder?.deadline?.title ?? null,
      }))}
    />
  );
}
