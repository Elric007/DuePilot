import { describe, it, expect, afterAll } from "vitest";
import { DeadlineType, WorkspaceRole, WorkspaceType } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { registerUser } from "@/services/auth.service";
import { createWorkspace } from "@/services/workspace.service";
import { createDeadline, listDeadlines } from "@/services/deadline.service";
import { uploadDocument } from "@/services/document.service";
import { DocumentExtractionSchema } from "@/lib/ai/extraction-schema";
import {
  signLocalDownloadToken,
  verifyLocalDownloadToken,
} from "@/lib/storage/storage";
import { ForbiddenError } from "@/lib/errors/app-error";
import {
  evaluateExtractionDataset,
  SAMPLE_DOCUMENT_EVAL_DATASET,
} from "./eval/sample-documents.dataset";

const createdUserIds: string[] = [];
const createdWorkspaceIds: string[] = [];
const VALID_PDF = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF");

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

describe("Phase 5: AI Evaluation Benchmark & Security Audit", () => {
  it("validates all sample dataset extractions against strict schema and achieves >= 90% accuracy", () => {
    for (const sample of SAMPLE_DOCUMENT_EVAL_DATASET) {
      const parsed = DocumentExtractionSchema.safeParse(sample.simulatedGeminiOutput);
      expect(parsed.success).toBe(true);
    }

    const report = evaluateExtractionDataset(SAMPLE_DOCUMENT_EVAL_DATASET);
    expect(report.totalCases).toBe(4);
    expect(report.accuracy).toBeGreaterThanOrEqual(0.9);
  });

  it("enforces RBAC: VIEWER can read but cannot mutate documents or deadlines", async () => {
    const owner = await registerUser({
      name: "RBAC Owner",
      email: `rbac-owner-${Date.now()}@duepilot.test`,
      password: "Password1234!",
      timezone: "UTC",
    });
    const viewer = await registerUser({
      name: "RBAC Viewer",
      email: `rbac-viewer-${Date.now()}@duepilot.test`,
      password: "Password1234!",
      timezone: "UTC",
    });
    createdUserIds.push(owner.id, viewer.id);

    const ws = await createWorkspace(owner.id, {
      name: "RBAC Business",
      type: WorkspaceType.BUSINESS,
    });
    createdWorkspaceIds.push(ws.id);

    await prisma.workspaceMember.create({
      data: {
        workspaceId: ws.id,
        userId: viewer.id,
        role: WorkspaceRole.VIEWER,
      },
    });

    // Viewer CAN list deadlines
    const list = await listDeadlines(viewer.id, ws.id);
    expect(list).toEqual([]);

    // Viewer CANNOT create deadlines or upload documents
    await expect(
      createDeadline(viewer.id, ws.id, {
        title: "Unauthorized Deadline",
        type: DeadlineType.CUSTOM,
        dueDate: "2027-05-01",
      })
    ).rejects.toThrow(ForbiddenError);

    await expect(
      uploadDocument(viewer.id, ws.id, {
        buffer: VALID_PDF,
        fileName: "unauthorized.pdf",
        declaredMime: "application/pdf",
        skipAi: true,
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it("rejects tampered, mismatched-path, and expired signed download tokens", () => {
    const path = "workspaces/w1/docs/d1/v1/file.pdf";
    const validToken = signLocalDownloadToken(path, 60);
    expect(verifyLocalDownloadToken(validToken, path)).toBe(true);

    // Path mismatch (IDOR attempt)
    expect(
      verifyLocalDownloadToken(validToken, "workspaces/w2/docs/d2/v1/file.pdf")
    ).toBe(false);

    // Tampered token
    expect(verifyLocalDownloadToken(`${validToken}tampered`, path)).toBe(false);

    // Expired token
    const expiredToken = signLocalDownloadToken(path, -10);
    expect(verifyLocalDownloadToken(expiredToken, path)).toBe(false);
  });
});
