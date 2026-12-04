import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

export interface LogActivityInput {
  workspaceId: string;
  actorId?: string | null;
  entityType: string;
  entityId: string;
  action: string;
  metadata?: Prisma.InputJsonValue;
}

export async function logActivity(
  input: LogActivityInput,
  tx?: Prisma.TransactionClient
) {
  const client = tx ?? prisma;
  return client.activityLog.create({
    data: {
      workspaceId: input.workspaceId,
      actorId: input.actorId ?? null,
      entityType: input.entityType,
      entityId: input.entityId,
      action: input.action,
      metadata: input.metadata ?? undefined,
    },
  });
}

export async function listWorkspaceActivity(workspaceId: string, limit = 25) {
  return prisma.activityLog.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      actor: {
        select: { id: true, name: true, email: true },
      },
    },
  });
}
