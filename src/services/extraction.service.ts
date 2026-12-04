import {
  DeadlineStatus,
  DocumentCategory,
  DocumentStatus,
  ExtractionStatus,
  Prisma,
  WorkspaceRole,
} from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { NotFoundError, ValidationError } from "@/lib/errors/app-error";
import { getPrivateObjectBytes } from "@/lib/storage/storage";
import { extractDocumentWithGemini } from "@/lib/ai/gemini";
import { DocumentExtractionSchema } from "@/lib/ai/extraction-schema";
import {
  calculateReminderSchedules,
  deriveDeadlinesFromVerifiedFields,
} from "@/lib/dates/deadline-calculator";
import { assertWorkspaceMember } from "./workspace.service";
import { logActivity } from "./activity.service";

export async function runExtractionForVersion(documentVersionId: string) {
  const version = await prisma.documentVersion.findUnique({
    where: { id: documentVersionId },
    include: {
      document: true,
      extraction: true,
    },
  });

  if (!version) {
    throw new NotFoundError("Document version not found");
  }

  try {
    const buffer = await getPrivateObjectBytes(version.storagePath);
    const result = await extractDocumentWithGemini({
      buffer,
      mimeType: version.mimeType,
      fileName: version.fileName,
    });

    await prisma.$transaction(async (tx) => {
      await tx.extraction.upsert({
        where: { documentVersionId: version.id },
        create: {
          documentVersionId: version.id,
          status: ExtractionStatus.COMPLETED,
          modelName: result.modelName,
          rawPayload: result.rawPayload as Prisma.InputJsonValue,
          structuredFields: result.structuredFields as unknown as Prisma.InputJsonValue,
          overallConfidence: result.overallConfidence,
          errorMessage: null,
        },
        update: {
          status: ExtractionStatus.COMPLETED,
          modelName: result.modelName,
          rawPayload: result.rawPayload as Prisma.InputJsonValue,
          structuredFields: result.structuredFields as unknown as Prisma.InputJsonValue,
          overallConfidence: result.overallConfidence,
          errorMessage: null,
        },
      });

      await tx.document.update({
        where: { id: version.documentId },
        data: { status: DocumentStatus.NEEDS_REVIEW },
      });
    });

    return { status: "COMPLETED" as const };
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI extraction failed";
    await prisma.$transaction(async (tx) => {
      await tx.extraction.upsert({
        where: { documentVersionId: version.id },
        create: {
          documentVersionId: version.id,
          status: ExtractionStatus.FAILED,
          modelName: "gemini-2.5-flash",
          errorMessage: message,
        },
        update: {
          status: ExtractionStatus.FAILED,
          errorMessage: message,
        },
      });

      await tx.document.update({
        where: { id: version.documentId },
        data: { status: DocumentStatus.FAILED },
      });
    });
    throw err;
  }
}

export async function retryExtraction(
  userId: string,
  workspaceId: string,
  extractionId: string
) {
  await assertWorkspaceMember(userId, workspaceId, WorkspaceRole.MEMBER);

  const extraction = await prisma.extraction.findFirst({
    where: {
      id: extractionId,
      documentVersion: {
        document: { workspaceId, deletedAt: null },
      },
    },
  });

  if (!extraction) {
    throw new NotFoundError("Extraction not found");
  }

  await prisma.document.updateMany({
    where: {
      versions: { some: { id: extraction.documentVersionId } },
      workspaceId,
    },
    data: { status: DocumentStatus.PROCESSING },
  });

  return runExtractionForVersion(extraction.documentVersionId);
}

export const approveExtractionSchema = z.object({
  documentTitle: z.string().trim().min(1).max(200),
  category: z.nativeEnum(DocumentCategory).optional(),
  expiryDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  renewalDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  noticePeriodDays: z.number().int().min(0).max(3650).nullable().optional(),
  autoRenewalEnabled: z.boolean().optional(),
  createDeadlines: z.boolean().default(true),
  structuredFields: DocumentExtractionSchema.optional(),
});

export async function approveExtraction(
  userId: string,
  workspaceId: string,
  extractionId: string,
  input: z.infer<typeof approveExtractionSchema>
) {
  const membership = await assertWorkspaceMember(
    userId,
    workspaceId,
    WorkspaceRole.MEMBER
  );

  const parsed = approveExtractionSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      "Invalid approval payload",
      parsed.error.flatten().fieldErrors
    );
  }

  const extraction = await prisma.extraction.findFirst({
    where: {
      id: extractionId,
      documentVersion: {
        document: { workspaceId, deletedAt: null },
      },
    },
    include: {
      documentVersion: {
        include: { document: true },
      },
    },
  });

  if (!extraction) {
    throw new NotFoundError("Extraction not found");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { timezone: true },
  });
  const timezone = user?.timezone ?? "UTC";

  const defaultReminderDays = Array.isArray(membership.workspace.defaultReminderDays)
    ? (membership.workspace.defaultReminderDays as number[])
    : [90, 30, 7, 1];

  const deadlineDrafts = parsed.data.createDeadlines
    ? deriveDeadlinesFromVerifiedFields({
        documentTitle: parsed.data.documentTitle,
        expiryDate: parsed.data.expiryDate,
        renewalDate: parsed.data.renewalDate,
        noticePeriodDays: parsed.data.noticePeriodDays,
        autoRenewalEnabled: parsed.data.autoRenewalEnabled,
      })
    : [];

  return prisma.$transaction(async (tx) => {
    const updatedExtraction = await tx.extraction.update({
      where: { id: extraction.id },
      data: {
        status: ExtractionStatus.APPROVED,
        reviewedById: userId,
        reviewedAt: new Date(),
        ...(parsed.data.structuredFields
          ? {
              structuredFields:
                parsed.data.structuredFields as unknown as Prisma.InputJsonValue,
            }
          : {}),
      },
    });

    await tx.document.update({
      where: { id: extraction.documentVersion.documentId },
      data: {
        title: parsed.data.documentTitle,
        status: DocumentStatus.VERIFIED,
        ...(parsed.data.category ? { category: parsed.data.category } : {}),
      },
    });

    const createdDeadlines = [];
    const now = new Date();

    for (const draft of deadlineDrafts) {
      const deadline = await tx.deadline.create({
        data: {
          workspaceId,
          documentId: extraction.documentVersion.documentId,
          assignedToId: userId,
          title: draft.title,
          description: draft.description,
          type: draft.type,
          status:
            draft.dueDate < now ? DeadlineStatus.OVERDUE : DeadlineStatus.UPCOMING,
          dueDate: draft.dueDate,
          timezone,
          noticePeriodDays: draft.noticePeriodDays,
        },
      });

      const reminderSchedules = calculateReminderSchedules(
        draft.dueDate,
        defaultReminderDays
      );

      for (const sched of reminderSchedules) {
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

      createdDeadlines.push(deadline);
    }

    await logActivity(
      {
        workspaceId,
        actorId: userId,
        entityType: "EXTRACTION",
        entityId: extraction.id,
        action: "EXTRACTION_APPROVED",
        metadata: {
          documentId: extraction.documentVersion.documentId,
          deadlinesCreated: createdDeadlines.length,
        },
      },
      tx
    );

    return {
      extraction: updatedExtraction,
      deadlines: createdDeadlines,
    };
  });
}
