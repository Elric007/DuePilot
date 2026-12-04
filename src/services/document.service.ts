import { DocumentCategory, DocumentStatus, Prisma, WorkspaceRole } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { ConflictError, NotFoundError } from "@/lib/errors/app-error";
import {
  buildStoragePath,
  createSignedDownloadUrl,
  deletePrivateObject,
  putPrivateObject,
  validateUploadedFile,
} from "@/lib/storage/storage";
import { assertWorkspaceMember } from "./workspace.service";
import { logActivity } from "./activity.service";
import { runExtractionForVersion } from "./extraction.service";

export interface UploadDocumentInput {
  buffer: Buffer;
  fileName: string;
  declaredMime?: string;
  title?: string;
  category?: DocumentCategory;
  forceDuplicate?: boolean;
  skipAi?: boolean;
}

export async function uploadDocument(
  userId: string,
  workspaceId: string,
  input: UploadDocumentInput
) {
  await assertWorkspaceMember(userId, workspaceId, WorkspaceRole.MEMBER);

  const validated = validateUploadedFile(
    input.buffer,
    input.fileName,
    input.declaredMime
  );

  if (!input.forceDuplicate) {
    const existingDuplicate = await prisma.documentVersion.findFirst({
      where: {
        sha256Hash: validated.sha256Hash,
        document: {
          workspaceId,
          deletedAt: null,
        },
      },
      include: {
        document: { select: { id: true, title: true } },
      },
    });

    if (existingDuplicate) {
      throw new ConflictError(
        `A matching file already exists in this workspace ("${existingDuplicate.document.title}").`
      );
    }
  }

  const derivedTitle =
    input.title?.trim() ||
    validated.originalName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");

  const created = await prisma.$transaction(async (tx) => {
    const doc = await tx.document.create({
      data: {
        workspaceId,
        uploadedById: userId,
        title: derivedTitle,
        category: input.category ?? DocumentCategory.OTHER,
        status: DocumentStatus.PROCESSING,
      },
    });

    const storagePath = buildStoragePath(workspaceId, doc.id, 1, validated.extension);
    await putPrivateObject(storagePath, validated.buffer, validated.mimeType);

    const version = await tx.documentVersion.create({
      data: {
        documentId: doc.id,
        versionNumber: 1,
        storagePath,
        fileName: validated.originalName,
        mimeType: validated.mimeType,
        fileSizeBytes: validated.sizeBytes,
        sha256Hash: validated.sha256Hash,
      },
    });

    const updatedDoc = await tx.document.update({
      where: { id: doc.id },
      data: { currentVersionId: version.id },
    });

    const extraction = await tx.extraction.create({
      data: {
        documentVersionId: version.id,
        status: "PENDING",
        modelName: "gemini-2.5-flash",
      },
    });

    await logActivity(
      {
        workspaceId,
        actorId: userId,
        entityType: "DOCUMENT",
        entityId: doc.id,
        action: "DOCUMENT_UPLOADED",
        metadata: {
          title: updatedDoc.title,
          fileName: validated.originalName,
          versionNumber: 1,
        },
      },
      tx
    );

    return { document: updatedDoc, version, extraction };
  });

  if (!input.skipAi) {
    // Run AI extraction; failures are persisted cleanly on the Extraction & Document records
    await runExtractionForVersion(created.version.id).catch(() => undefined);
  }

  return getDocumentDetails(userId, workspaceId, created.document.id);
}

export async function uploadDocumentVersion(
  userId: string,
  workspaceId: string,
  documentId: string,
  input: { buffer: Buffer; fileName: string; declaredMime?: string; skipAi?: boolean }
) {
  await assertWorkspaceMember(userId, workspaceId, WorkspaceRole.MEMBER);

  const doc = await prisma.document.findFirst({
    where: { id: documentId, workspaceId, deletedAt: null },
    include: {
      versions: {
        orderBy: { versionNumber: "desc" },
        take: 1,
      },
    },
  });

  if (!doc) {
    throw new NotFoundError("Document not found");
  }

  const validated = validateUploadedFile(
    input.buffer,
    input.fileName,
    input.declaredMime
  );
  const nextVersion = (doc.versions[0]?.versionNumber ?? 0) + 1;
  const storagePath = buildStoragePath(
    workspaceId,
    doc.id,
    nextVersion,
    validated.extension
  );

  await putPrivateObject(storagePath, validated.buffer, validated.mimeType);

  const version = await prisma.$transaction(async (tx) => {
    const newVer = await tx.documentVersion.create({
      data: {
        documentId: doc.id,
        versionNumber: nextVersion,
        storagePath,
        fileName: validated.originalName,
        mimeType: validated.mimeType,
        fileSizeBytes: validated.sizeBytes,
        sha256Hash: validated.sha256Hash,
      },
    });

    await tx.document.update({
      where: { id: doc.id },
      data: {
        currentVersionId: newVer.id,
        status: DocumentStatus.PROCESSING,
      },
    });

    await tx.extraction.create({
      data: {
        documentVersionId: newVer.id,
        status: "PENDING",
        modelName: "gemini-2.5-flash",
      },
    });

    await logActivity(
      {
        workspaceId,
        actorId: userId,
        entityType: "DOCUMENT",
        entityId: doc.id,
        action: "DOCUMENT_VERSION_UPLOADED",
        metadata: { versionNumber: nextVersion, fileName: validated.originalName },
      },
      tx
    );

    return newVer;
  });

  if (!input.skipAi) {
    await runExtractionForVersion(version.id).catch(() => undefined);
  }

  return getDocumentDetails(userId, workspaceId, doc.id);
}

export async function listDocuments(
  userId: string,
  workspaceId: string,
  filters?: {
    q?: string;
    category?: DocumentCategory;
    status?: DocumentStatus;
    page?: number;
    pageSize?: number;
  }
) {
  await assertWorkspaceMember(userId, workspaceId, WorkspaceRole.VIEWER);

  const page = Math.max(1, filters?.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, filters?.pageSize ?? 20));
  const q = filters?.q?.trim();

  const where: Prisma.DocumentWhereInput = {
    workspaceId,
    deletedAt: null,
    ...(filters?.category ? { category: filters.category } : {}),
    ...(filters?.status ? { status: filters.status } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            {
              versions: {
                some: { fileName: { contains: q, mode: "insensitive" } },
              },
            },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.document.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        uploadedBy: { select: { id: true, name: true } },
        versions: {
          orderBy: { versionNumber: "desc" },
          take: 1,
          include: {
            extraction: {
              select: { id: true, status: true, overallConfidence: true },
            },
          },
        },
        _count: { select: { versions: true, deadlines: true } },
      },
    }),
    prisma.document.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  };
}

export async function getDocumentDetails(
  userId: string,
  workspaceId: string,
  documentId: string
) {
  await assertWorkspaceMember(userId, workspaceId, WorkspaceRole.VIEWER);

  const document = await prisma.document.findFirst({
    where: { id: documentId, workspaceId, deletedAt: null },
    include: {
      uploadedBy: { select: { id: true, name: true, email: true } },
      versions: {
        orderBy: { versionNumber: "desc" },
        include: {
          extraction: true,
        },
      },
      deadlines: {
        orderBy: { dueDate: "asc" },
      },
    },
  });

  if (!document) {
    throw new NotFoundError("Document not found");
  }

  return document;
}

export async function getDocumentDownloadUrl(
  userId: string,
  workspaceId: string,
  documentId: string,
  versionId?: string
) {
  await assertWorkspaceMember(userId, workspaceId, WorkspaceRole.VIEWER);

  const doc = await prisma.document.findFirst({
    where: { id: documentId, workspaceId, deletedAt: null },
    include: {
      versions: {
        orderBy: { versionNumber: "desc" },
      },
    },
  });

  if (!doc) {
    throw new NotFoundError("Document not found");
  }

  const version = versionId
    ? doc.versions.find((v) => v.id === versionId)
    : doc.versions[0];

  if (!version) {
    throw new NotFoundError("Document version not found");
  }

  const url = await createSignedDownloadUrl(
    workspaceId,
    doc.id,
    version.id,
    version.storagePath,
    60
  );

  return {
    url,
    fileName: version.fileName,
    mimeType: version.mimeType,
  };
}

export async function deleteDocument(
  userId: string,
  workspaceId: string,
  documentId: string
) {
  await assertWorkspaceMember(userId, workspaceId, WorkspaceRole.MEMBER);

  const doc = await prisma.document.findFirst({
    where: { id: documentId, workspaceId, deletedAt: null },
    include: { versions: true },
  });

  if (!doc) {
    throw new NotFoundError("Document not found");
  }

  await prisma.$transaction(async (tx) => {
    await tx.document.update({
      where: { id: doc.id },
      data: { deletedAt: new Date(), status: DocumentStatus.ARCHIVED },
    });

    // Cancel pending reminders for deadlines linked to this document
    const linkedDeadlines = await tx.deadline.findMany({
      where: { documentId: doc.id, workspaceId },
      select: { id: true },
    });

    if (linkedDeadlines.length > 0) {
      await tx.reminder.updateMany({
        where: {
          deadlineId: { in: linkedDeadlines.map((d) => d.id) },
          status: "PENDING",
        },
        data: { status: "CANCELED" },
      });
    }

    await logActivity(
      {
        workspaceId,
        actorId: userId,
        entityType: "DOCUMENT",
        entityId: doc.id,
        action: "DOCUMENT_DELETED",
        metadata: { title: doc.title },
      },
      tx
    );
  });

  // Clean up private storage objects asynchronously
  await Promise.allSettled(
    doc.versions.map((v) => deletePrivateObject(v.storagePath))
  );

  return { deleted: true };
}
