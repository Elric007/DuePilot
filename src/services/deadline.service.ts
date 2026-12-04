import { DeadlineStatus, DeadlineType, Prisma, WorkspaceRole } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { NotFoundError, ValidationError } from "@/lib/errors/app-error";
import {
  calculateReminderSchedules,
  parseIsoDateStrict,
} from "@/lib/dates/deadline-calculator";
import { assertWorkspaceMember } from "./workspace.service";
import { logActivity } from "./activity.service";

export const createDeadlineSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().trim().max(1000).optional().nullable(),
  type: z.nativeEnum(DeadlineType).default(DeadlineType.CUSTOM),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
  documentId: z.string().optional().nullable(),
  assignedToId: z.string().optional().nullable(),
  noticePeriodDays: z.number().int().min(0).max(3650).optional().nullable(),
  reminderDays: z
    .array(z.number().int().min(0).max(365))
    .max(12)
    .optional(),
});

export const updateDeadlineSchema = z.object({
  action: z.enum(["EDIT", "COMPLETE", "POSTPONE"]).default("EDIT"),
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(1000).optional().nullable(),
  type: z.nativeEnum(DeadlineType).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  assignedToId: z.string().optional().nullable(),
  postponeReason: z.string().trim().max(300).optional(),
  reminderDays: z.array(z.number().int().min(0).max(365)).max(12).optional(),
});

export async function listDeadlines(
  userId: string,
  workspaceId: string,
  filters?: {
    status?: DeadlineStatus;
    type?: DeadlineType;
    q?: string;
    from?: Date;
    to?: Date;
  }
) {
  await assertWorkspaceMember(userId, workspaceId, WorkspaceRole.VIEWER);

  const q = filters?.q?.trim();
  const where: Prisma.DeadlineWhereInput = {
    workspaceId,
    ...(filters?.status ? { status: filters.status } : {}),
    ...(filters?.type ? { type: filters.type } : {}),
    ...(filters?.from || filters?.to
      ? {
          dueDate: {
            ...(filters.from ? { gte: filters.from } : {}),
            ...(filters.to ? { lte: filters.to } : {}),
          },
        }
      : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  return prisma.deadline.findMany({
    where,
    orderBy: { dueDate: "asc" },
    include: {
      document: { select: { id: true, title: true, category: true } },
      assignedTo: { select: { id: true, name: true, email: true } },
      reminders: {
        orderBy: { daysBefore: "desc" },
        select: { id: true, daysBefore: true, scheduledFor: true, status: true },
      },
    },
  });
}

export async function createDeadline(
  userId: string,
  workspaceId: string,
  input: z.infer<typeof createDeadlineSchema>
) {
  const membership = await assertWorkspaceMember(
    userId,
    workspaceId,
    WorkspaceRole.MEMBER
  );

  const parsed = createDeadlineSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      "Invalid deadline data",
      parsed.error.flatten().fieldErrors
    );
  }

  const dueDate = parseIsoDateStrict(parsed.data.dueDate);
  const now = new Date();

  if (parsed.data.assignedToId) {
    await assertWorkspaceMember(
      parsed.data.assignedToId,
      workspaceId,
      WorkspaceRole.VIEWER
    );
  }

  if (parsed.data.documentId) {
    const doc = await prisma.document.findFirst({
      where: { id: parsed.data.documentId, workspaceId, deletedAt: null },
      select: { id: true },
    });
    if (!doc) {
      throw new NotFoundError("Linked document not found in this workspace");
    }
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { timezone: true },
  });

  const reminderOffsets =
    parsed.data.reminderDays ??
    (Array.isArray(membership.workspace.defaultReminderDays)
      ? (membership.workspace.defaultReminderDays as number[])
      : [90, 60, 30, 7, 1]);

  return prisma.$transaction(async (tx) => {
    const deadline = await tx.deadline.create({
      data: {
        workspaceId,
        documentId: parsed.data.documentId ?? null,
        assignedToId: parsed.data.assignedToId ?? userId,
        title: parsed.data.title,
        description: parsed.data.description ?? null,
        type: parsed.data.type,
        status: dueDate < now ? DeadlineStatus.OVERDUE : DeadlineStatus.UPCOMING,
        dueDate,
        timezone: user?.timezone ?? "UTC",
        noticePeriodDays: parsed.data.noticePeriodDays ?? null,
      },
    });

    const schedules = calculateReminderSchedules(dueDate, reminderOffsets);
    for (const sched of schedules) {
      if (sched.scheduledFor > now) {
        await tx.reminder.create({
          data: {
            deadlineId: deadline.id,
            workspaceId,
            daysBefore: sched.daysBefore,
            scheduledFor: sched.scheduledFor,
            status: "PENDING",
            idempotencyKey: `${deadline.id}:${sched.daysBefore}:${sched.scheduledFor.toISOString()}`,
          },
        });
      }
    }

    await logActivity(
      {
        workspaceId,
        actorId: userId,
        entityType: "DEADLINE",
        entityId: deadline.id,
        action: "DEADLINE_CREATED",
        metadata: { title: deadline.title, dueDate: parsed.data.dueDate },
      },
      tx
    );

    return deadline;
  });
}

export async function updateDeadline(
  userId: string,
  workspaceId: string,
  deadlineId: string,
  input: z.infer<typeof updateDeadlineSchema>
) {
  await assertWorkspaceMember(userId, workspaceId, WorkspaceRole.MEMBER);

  const parsed = updateDeadlineSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      "Invalid deadline update",
      parsed.error.flatten().fieldErrors
    );
  }

  const existing = await prisma.deadline.findFirst({
    where: { id: deadlineId, workspaceId },
  });
  if (!existing) {
    throw new NotFoundError("Deadline not found");
  }

  const now = new Date();

  if (parsed.data.action === "COMPLETE") {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.deadline.update({
        where: { id: deadlineId },
        data: {
          status: DeadlineStatus.COMPLETED,
          completedAt: now,
        },
      });

      await tx.reminder.updateMany({
        where: { deadlineId, status: "PENDING" },
        data: { status: "CANCELED" },
      });

      await logActivity(
        {
          workspaceId,
          actorId: userId,
          entityType: "DEADLINE",
          entityId: deadlineId,
          action: "DEADLINE_COMPLETED",
          metadata: { title: existing.title },
        },
        tx
      );

      return updated;
    });
  }

  if (parsed.data.assignedToId) {
    await assertWorkspaceMember(
      parsed.data.assignedToId,
      workspaceId,
      WorkspaceRole.VIEWER
    );
  }

  const nextDueDate = parsed.data.dueDate
    ? parseIsoDateStrict(parsed.data.dueDate)
    : existing.dueDate;

  return prisma.$transaction(async (tx) => {
    const nextStatus =
      existing.status === DeadlineStatus.COMPLETED
        ? DeadlineStatus.COMPLETED
        : nextDueDate < now
        ? DeadlineStatus.OVERDUE
        : DeadlineStatus.UPCOMING;

    const updated = await tx.deadline.update({
      where: { id: deadlineId },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.description !== undefined
          ? { description: parsed.data.description }
          : {}),
        ...(parsed.data.type !== undefined ? { type: parsed.data.type } : {}),
        ...(parsed.data.assignedToId !== undefined
          ? { assignedToId: parsed.data.assignedToId }
          : {}),
        dueDate: nextDueDate,
        status: nextStatus,
      },
    });

    if (parsed.data.dueDate || parsed.data.reminderDays) {
      await tx.reminder.updateMany({
        where: { deadlineId, status: "PENDING" },
        data: { status: "CANCELED" },
      });

      const offsets = parsed.data.reminderDays ?? [90, 60, 30, 7, 1];
      const schedules = calculateReminderSchedules(nextDueDate, offsets);
      for (const sched of schedules) {
        if (sched.scheduledFor > now) {
          await tx.reminder.upsert({
            where: {
              idempotencyKey: `${deadlineId}:${sched.daysBefore}:${sched.scheduledFor.toISOString()}`,
            },
            create: {
              deadlineId,
              workspaceId,
              daysBefore: sched.daysBefore,
              scheduledFor: sched.scheduledFor,
              status: "PENDING",
              idempotencyKey: `${deadlineId}:${sched.daysBefore}:${sched.scheduledFor.toISOString()}`,
            },
            update: {
              status: "PENDING",
            },
          });
        }
      }
    }

    await logActivity(
      {
        workspaceId,
        actorId: userId,
        entityType: "DEADLINE",
        entityId: deadlineId,
        action:
          parsed.data.action === "POSTPONE"
            ? "DEADLINE_POSTPONED"
            : "DEADLINE_UPDATED",
        metadata: {
          title: updated.title,
          dueDate: nextDueDate.toISOString().slice(0, 10),
          reason: parsed.data.postponeReason,
        },
      },
      tx
    );

    return updated;
  });
}

export async function deleteDeadline(
  userId: string,
  workspaceId: string,
  deadlineId: string
) {
  await assertWorkspaceMember(userId, workspaceId, WorkspaceRole.MEMBER);

  const existing = await prisma.deadline.findFirst({
    where: { id: deadlineId, workspaceId },
  });
  if (!existing) {
    throw new NotFoundError("Deadline not found");
  }

  await prisma.$transaction(async (tx) => {
    await tx.deadline.delete({ where: { id: deadlineId } });
    await logActivity(
      {
        workspaceId,
        actorId: userId,
        entityType: "DEADLINE",
        entityId: deadlineId,
        action: "DEADLINE_DELETED",
        metadata: { title: existing.title },
      },
      tx
    );
  });

  return { deleted: true };
}
