import { WorkspaceRole, WorkspaceType } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors/app-error";
import { logActivity } from "./activity.service";

const ROLE_RANK: Record<WorkspaceRole, number> = {
  VIEWER: 1,
  MEMBER: 2,
  ADMIN: 3,
  OWNER: 4,
};

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2, "Workspace name must be at least 2 characters").max(80),
  type: z.nativeEnum(WorkspaceType),
});

export const updateWorkspaceSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  defaultReminderDays: z.array(z.number().int().min(1).max(365)).min(1).max(10).optional(),
});

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = Math.random().toString(36).substring(2, 7);
  return `${base || "workspace"}-${suffix}`;
}

export async function assertWorkspaceMember(
  userId: string,
  workspaceId: string,
  minRole: WorkspaceRole = WorkspaceRole.VIEWER
) {
  const membership = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: { workspaceId, userId },
    },
    include: {
      workspace: true,
    },
  });

  if (!membership) {
    throw new ForbiddenError("You do not have access to this workspace");
  }

  if (ROLE_RANK[membership.role] < ROLE_RANK[minRole]) {
    throw new ForbiddenError(`Requires ${minRole} role or higher`);
  }

  return membership;
}

export async function listUserWorkspaces(userId: string) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: {
      workspace: {
        include: {
          _count: {
            select: {
              members: true,
              documents: { where: { deletedAt: null } },
              deadlines: true,
            },
          },
        },
      },
    },
  });

  return memberships.map((m) => ({
    id: m.workspace.id,
    name: m.workspace.name,
    slug: m.workspace.slug,
    type: m.workspace.type,
    role: m.role,
    defaultReminderDays: m.workspace.defaultReminderDays as number[],
    counts: m.workspace._count,
    createdAt: m.workspace.createdAt,
  }));
}

export async function createWorkspace(
  userId: string,
  input: z.infer<typeof createWorkspaceSchema>
) {
  const parsed = createWorkspaceSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError("Invalid workspace data", parsed.error.flatten().fieldErrors);
  }

  return prisma.$transaction(async (tx) => {
    const workspace = await tx.workspace.create({
      data: {
        name: parsed.data.name,
        slug: slugify(parsed.data.name),
        type: parsed.data.type,
        defaultReminderDays: [90, 30, 7, 1],
      },
    });

    await tx.workspaceMember.create({
      data: {
        workspaceId: workspace.id,
        userId,
        role: WorkspaceRole.OWNER,
      },
    });

    await logActivity(
      {
        workspaceId: workspace.id,
        actorId: userId,
        entityType: "WORKSPACE",
        entityId: workspace.id,
        action: "WORKSPACE_CREATED",
        metadata: { name: workspace.name, type: workspace.type },
      },
      tx
    );

    return workspace;
  });
}

export async function updateWorkspace(
  userId: string,
  workspaceId: string,
  input: z.infer<typeof updateWorkspaceSchema>
) {
  await assertWorkspaceMember(userId, workspaceId, WorkspaceRole.ADMIN);

  const parsed = updateWorkspaceSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError("Invalid workspace update", parsed.error.flatten().fieldErrors);
  }

  const workspace = await prisma.workspace.update({
    where: { id: workspaceId },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.defaultReminderDays !== undefined
        ? { defaultReminderDays: parsed.data.defaultReminderDays }
        : {}),
    },
  });

  await logActivity({
    workspaceId,
    actorId: userId,
    entityType: "WORKSPACE",
    entityId: workspaceId,
    action: "WORKSPACE_UPDATED",
    metadata: parsed.data,
  });

  return workspace;
}

export async function getWorkspaceDetails(userId: string, workspaceId: string) {
  const membership = await assertWorkspaceMember(userId, workspaceId, WorkspaceRole.VIEWER);

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    include: {
      members: {
        include: {
          user: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!workspace) {
    throw new NotFoundError("Workspace not found");
  }

  return {
    ...workspace,
    currentUserRole: membership.role,
  };
}

export async function getWorkspaceDashboard(userId: string, workspaceId: string) {
  const membership = await assertWorkspaceMember(userId, workspaceId, WorkspaceRole.VIEWER);
  const now = new Date();
  const sixMonthsLater = new Date(now);
  sixMonthsLater.setMonth(sixMonthsLater.getMonth() + 6);

  const [
    activeDocumentsCount,
    needsReviewCount,
    upcomingDeadlinesCount,
    overdueDeadlinesCount,
    completedDeadlinesCount,
    upcomingDeadlines,
    recentDocuments,
    pendingReviewDocument,
    timelineDeadlines,
    unreadNotificationsCount,
  ] = await Promise.all([
    prisma.document.count({
      where: { workspaceId, deletedAt: null, status: { not: "ARCHIVED" } },
    }),
    prisma.document.count({
      where: { workspaceId, deletedAt: null, status: "NEEDS_REVIEW" },
    }),
    prisma.deadline.count({
      where: {
        workspaceId,
        status: "UPCOMING",
        dueDate: { gte: now },
      },
    }),
    prisma.deadline.count({
      where: {
        workspaceId,
        OR: [
          { status: "OVERDUE" },
          { status: "UPCOMING", dueDate: { lt: now } },
        ],
      },
    }),
    prisma.deadline.count({
      where: { workspaceId, status: "COMPLETED" },
    }),
    prisma.deadline.findMany({
      where: {
        workspaceId,
        status: { in: ["UPCOMING", "OVERDUE"] },
      },
      orderBy: { dueDate: "asc" },
      take: 6,
      include: {
        document: {
          select: { id: true, title: true, category: true },
        },
      },
    }),
    prisma.document.findMany({
      where: { workspaceId, deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 4,
      include: {
        versions: {
          orderBy: { versionNumber: "desc" },
          take: 1,
          select: { fileName: true, mimeType: true },
        },
      },
    }),
    prisma.document.findFirst({
      where: { workspaceId, deletedAt: null, status: "NEEDS_REVIEW" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        category: true,
        createdAt: true,
      },
    }),
    prisma.deadline.findMany({
      where: {
        workspaceId,
        status: { in: ["UPCOMING", "OVERDUE"] },
        dueDate: { gte: now, lte: sixMonthsLater },
      },
      orderBy: { dueDate: "asc" },
      take: 20,
      select: {
        id: true,
        title: true,
        type: true,
        status: true,
        dueDate: true,
      },
    }),
    prisma.notificationLog.count({
      where: {
        workspaceId,
        userId,
        channel: "IN_APP",
        readAt: null,
      },
    }),
  ]);

  return {
    workspace: {
      id: membership.workspace.id,
      name: membership.workspace.name,
      type: membership.workspace.type,
      role: membership.role,
    },
    kpis: {
      activeDocuments: activeDocumentsCount,
      upcomingDeadlines: upcomingDeadlinesCount,
      overdueDeadlines: overdueDeadlinesCount,
      completedActions: completedDeadlinesCount,
      needsReview: needsReviewCount,
      attentionCount: overdueDeadlinesCount + needsReviewCount,
      unreadNotifications: unreadNotificationsCount,
    },
    upcomingDeadlines,
    recentDocuments,
    pendingReviewDocument,
    timelineDeadlines,
  };
}
