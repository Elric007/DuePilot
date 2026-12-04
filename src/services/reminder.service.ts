import {
  DeadlineStatus,
  NotificationChannel,
  NotificationDeliveryStatus,
  ReminderStatus,
  WorkspaceRole,
} from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { NotFoundError } from "@/lib/errors/app-error";
import {
  sendReminderEmail,
  type EmailSendResult,
  type SendReminderEmailInput,
} from "@/lib/email/resend";
import { assertWorkspaceMember } from "./workspace.service";

export type EmailSenderFn = (
  input: SendReminderEmailInput
) => Promise<EmailSendResult>;

export interface ReminderRunSummary {
  overdueTransitioned: number;
  processed: number;
  sent: number;
  failed: number;
  skippedAlreadyClaimed: number;
}

const MAX_RETRIES = 3;

/**
 * Idempotent scheduled reminder processor:
 * 1. Transitions UPCOMING deadlines past dueDate to OVERDUE.
 * 2. Atomically claims each due PENDING reminder (status PENDING -> PROCESSING).
 * 3. Sends email + records in-app notification + logs delivery/failure.
 */
export async function processDueReminders(options?: {
  now?: Date;
  emailSender?: EmailSenderFn;
}): Promise<ReminderRunSummary> {
  const now = options?.now ?? new Date();
  const emailSender = options?.emailSender ?? sendReminderEmail;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  // 1. Transition overdue deadlines
  const overdueRes = await prisma.deadline.updateMany({
    where: {
      status: DeadlineStatus.UPCOMING,
      dueDate: { lt: now },
    },
    data: { status: DeadlineStatus.OVERDUE },
  });

  // 2. Find due PENDING reminders
  const dueReminders = await prisma.reminder.findMany({
    where: {
      status: ReminderStatus.PENDING,
      scheduledFor: { lte: now },
      deadline: {
        status: { in: [DeadlineStatus.UPCOMING, DeadlineStatus.OVERDUE] },
      },
    },
    include: {
      workspace: {
        include: {
          members: {
            where: { role: WorkspaceRole.OWNER },
            take: 1,
            include: {
              user: { select: { id: true, name: true, email: true } },
            },
          },
        },
      },
      deadline: {
        include: {
          assignedTo: { select: { id: true, name: true, email: true } },
        },
      },
    },
    take: 100,
  });

  const summary: ReminderRunSummary = {
    overdueTransitioned: overdueRes.count,
    processed: 0,
    sent: 0,
    failed: 0,
    skippedAlreadyClaimed: 0,
  };

  for (const reminder of dueReminders) {
    // Atomic claim prevents duplicate sends across concurrent workers
    const claim = await prisma.reminder.updateMany({
      where: {
        id: reminder.id,
        status: ReminderStatus.PENDING,
      },
      data: {
        status: ReminderStatus.PROCESSING,
        lastAttemptAt: now,
      },
    });

    if (claim.count === 0) {
      summary.skippedAlreadyClaimed += 1;
      continue;
    }

    summary.processed += 1;

    const recipientUser =
      reminder.deadline.assignedTo ?? reminder.workspace.members[0]?.user;

    if (!recipientUser) {
      await prisma.reminder.update({
        where: { id: reminder.id },
        data: { status: ReminderStatus.FAILED, retryCount: MAX_RETRIES },
      });
      summary.failed += 1;
      continue;
    }

    const dueDateFormatted = reminder.deadline.dueDate.toLocaleDateString(
      "en-GB",
      { day: "2-digit", month: "short", year: "numeric" }
    );

    try {
      const emailResult = await emailSender({
        to: recipientUser.email,
        recipientName: recipientUser.name,
        deadlineTitle: reminder.deadline.title,
        dueDateFormatted,
        daysBefore: reminder.daysBefore,
        workspaceName: reminder.workspace.name,
        idempotencyKey: reminder.idempotencyKey,
        dashboardUrl: `${appUrl}/deadlines`,
      });

      await prisma.$transaction([
        prisma.reminder.update({
          where: { id: reminder.id },
          data: { status: ReminderStatus.SENT },
        }),
        prisma.notificationLog.create({
          data: {
            reminderId: reminder.id,
            workspaceId: reminder.workspaceId,
            userId: recipientUser.id,
            channel: NotificationChannel.EMAIL,
            recipient: recipientUser.email,
            status: NotificationDeliveryStatus.SENT,
            providerMessageId: emailResult.providerMessageId,
          },
        }),
        prisma.notificationLog.create({
          data: {
            reminderId: reminder.id,
            workspaceId: reminder.workspaceId,
            userId: recipientUser.id,
            channel: NotificationChannel.IN_APP,
            recipient: recipientUser.id,
            status: NotificationDeliveryStatus.SENT,
          },
        }),
      ]);

      summary.sent += 1;
    } catch (err) {
      const nextRetry = reminder.retryCount + 1;
      const exhausted = nextRetry >= MAX_RETRIES;
      const errorMessage =
        err instanceof Error ? err.message : "Unknown delivery error";

      await prisma.$transaction([
        prisma.reminder.update({
          where: { id: reminder.id },
          data: {
            status: exhausted ? ReminderStatus.FAILED : ReminderStatus.PENDING,
            retryCount: nextRetry,
          },
        }),
        prisma.notificationLog.create({
          data: {
            reminderId: reminder.id,
            workspaceId: reminder.workspaceId,
            userId: recipientUser.id,
            channel: NotificationChannel.EMAIL,
            recipient: recipientUser.email,
            status: NotificationDeliveryStatus.FAILED,
            errorMessage,
          },
        }),
      ]);

      summary.failed += 1;
    }
  }

  return summary;
}

export async function listWorkspaceNotifications(
  userId: string,
  workspaceId: string
) {
  await assertWorkspaceMember(userId, workspaceId, WorkspaceRole.VIEWER);

  return prisma.notificationLog.findMany({
    where: { workspaceId, userId },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      reminder: {
        include: {
          deadline: {
            select: { id: true, title: true, dueDate: true, type: true },
          },
        },
      },
    },
  });
}

export async function markNotificationRead(
  userId: string,
  workspaceId: string,
  notificationId: string
) {
  await assertWorkspaceMember(userId, workspaceId, WorkspaceRole.VIEWER);

  const notif = await prisma.notificationLog.findFirst({
    where: { id: notificationId, workspaceId, userId },
  });

  if (!notif) {
    throw new NotFoundError("Notification not found");
  }

  return prisma.notificationLog.update({
    where: { id: notif.id },
    data: { readAt: new Date() },
  });
}
