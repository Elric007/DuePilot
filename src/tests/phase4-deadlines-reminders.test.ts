import { describe, it, expect, afterAll } from "vitest";
import { DeadlineType, ReminderStatus, WorkspaceType } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { registerUser } from "@/services/auth.service";
import { createWorkspace } from "@/services/workspace.service";
import {
  createDeadline,
  listDeadlines,
  updateDeadline,
} from "@/services/deadline.service";
import { processDueReminders } from "@/services/reminder.service";

const createdUserIds: string[] = [];
const createdWorkspaceIds: string[] = [];

afterAll(async () => {
  if (createdWorkspaceIds.length > 0) {
    await prisma.workspace.deleteMany({
      where: { id: { in: createdWorkspaceIds } },
    });
  }
  if (createdUserIds.length > 0) {
    await prisma.user.deleteMany({
      where: { id: { in: createdUserIds } },
    });
  }
  await prisma.$disconnect();
});

describe("Phase 4: Deadlines, Idempotent Reminders & Failure Retries", () => {
  it("creates, postpones, and completes deadlines while managing pending reminders", async () => {
    const owner = await registerUser({
      name: "Deadline Owner",
      email: `dl-owner-${Date.now()}@duepilot.test`,
      password: "Password1234!",
      timezone: "UTC",
    });
    createdUserIds.push(owner.id);

    const ws = await createWorkspace(owner.id, {
      name: "Operations",
      type: WorkspaceType.BUSINESS,
    });
    createdWorkspaceIds.push(ws.id);

    const dl = await createDeadline(owner.id, ws.id, {
      title: "Annual SaaS License",
      type: DeadlineType.RENEWAL,
      dueDate: "2027-08-15",
      reminderDays: [60, 30, 7, 1],
    });

    const initialList = await listDeadlines(owner.id, ws.id);
    expect(initialList).toHaveLength(1);
    expect(initialList[0].reminders).toHaveLength(4);

    // Postpone by 1 month
    await updateDeadline(owner.id, ws.id, dl.id, {
      action: "POSTPONE",
      dueDate: "2027-09-15",
      postponeReason: "Vendor extension",
      reminderDays: [30, 7],
    });

    const pendingAfterPostpone = await prisma.reminder.count({
      where: { deadlineId: dl.id, status: ReminderStatus.PENDING },
    });
    expect(pendingAfterPostpone).toBe(2);

    // Complete cancels remaining pending reminders
    await updateDeadline(owner.id, ws.id, dl.id, { action: "COMPLETE" });
    const pendingAfterComplete = await prisma.reminder.count({
      where: { deadlineId: dl.id, status: ReminderStatus.PENDING },
    });
    expect(pendingAfterComplete).toBe(0);
  });

  it("enforces strict reminder idempotency (zero duplicate emails) and logs retry failures", async () => {
    const owner = await registerUser({
      name: "Reminder Owner",
      email: `rem-owner-${Date.now()}@duepilot.test`,
      password: "Password1234!",
      timezone: "UTC",
    });
    createdUserIds.push(owner.id);

    const ws = await createWorkspace(owner.id, {
      name: "Reminder Vault",
      type: WorkspaceType.PERSONAL,
    });
    createdWorkspaceIds.push(ws.id);

    // Create a deadline due in 10 days with a 30-day reminder (scheduled in the past -> due immediately)
    const futureDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    const futureIso = futureDate.toISOString().slice(0, 10);

    const dl = await createDeadline(owner.id, ws.id, {
      title: "Passport Renewal",
      type: DeadlineType.EXPIRATION,
      dueDate: futureIso,
      reminderDays: [7],
    });

    // Manually insert a due PENDING reminder for testing immediate dispatch
    const dueReminder = await prisma.reminder.create({
      data: {
        deadlineId: dl.id,
        workspaceId: ws.id,
        daysBefore: 10,
        scheduledFor: new Date(Date.now() - 60_000),
        status: ReminderStatus.PENDING,
        idempotencyKey: `test-idem-${dl.id}`,
      },
    });

    let sentCount = 0;
    const mockEmailSender = async () => {
      sentCount += 1;
      return { providerMessageId: `msg_${sentCount}` };
    };

    // Run twice concurrently to prove idempotency
    const [run1, run2] = await Promise.all([
      processDueReminders({ emailSender: mockEmailSender }),
      processDueReminders({ emailSender: mockEmailSender }),
    ]);

    expect(sentCount).toBe(1);
    expect(run1.sent + run2.sent).toBe(1);

    const updatedReminder = await prisma.reminder.findUnique({
      where: { id: dueReminder.id },
    });
    expect(updatedReminder?.status).toBe(ReminderStatus.SENT);

    // Test retry & failure logging
    const failingReminder = await prisma.reminder.create({
      data: {
        deadlineId: dl.id,
        workspaceId: ws.id,
        daysBefore: 9,
        scheduledFor: new Date(Date.now() - 60_000),
        status: ReminderStatus.PENDING,
        idempotencyKey: `test-fail-${dl.id}`,
      },
    });

    const failingSender = async () => {
      throw new Error("Simulated SMTP timeout");
    };

    // 3 attempts -> transitions to FAILED
    await processDueReminders({ emailSender: failingSender });
    await processDueReminders({ emailSender: failingSender });
    await processDueReminders({ emailSender: failingSender });

    const failedRow = await prisma.reminder.findUnique({
      where: { id: failingReminder.id },
    });
    expect(failedRow?.status).toBe(ReminderStatus.FAILED);
    expect(failedRow?.retryCount).toBe(3);

    const failedLogs = await prisma.notificationLog.count({
      where: { reminderId: failingReminder.id, status: "FAILED" },
    });
    expect(failedLogs).toBe(3);
  });
});
