import { describe, it, expect, afterAll } from "vitest";
import { DocumentCategory, WorkspaceType } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { registerUser } from "@/services/auth.service";
import { createWorkspace } from "@/services/workspace.service";
import {
  deleteDocument,
  getDocumentDownloadUrl,
  uploadDocument,
  uploadDocumentVersion,
} from "@/services/document.service";
import { approveExtraction } from "@/services/extraction.service";
import { validateUploadedFile } from "@/lib/storage/storage";
import { DocumentExtractionSchema } from "@/lib/ai/extraction-schema";
import {
  calculateReminderSchedules,
  deriveDeadlinesFromVerifiedFields,
  parseIsoDateStrict,
} from "@/lib/dates/deadline-calculator";
import { ConflictError, ForbiddenError, ValidationError } from "@/lib/errors/app-error";

const createdUserIds: string[] = [];
const createdWorkspaceIds: string[] = [];

const VALID_PDF_BUFFER = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF");
const VALID_PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);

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

describe("Phase 3: Document Validation, AI Schema, Deterministic Dates & Storage", () => {
  it("validates magic bytes and rejects spoofed or oversized files", () => {
    const validPdf = validateUploadedFile(VALID_PDF_BUFFER, "policy.pdf", "application/pdf");
    expect(validPdf.mimeType).toBe("application/pdf");
    expect(validPdf.extension).toBe("pdf");

    const validPng = validateUploadedFile(VALID_PNG_BUFFER, "receipt.png", "image/png");
    expect(validPng.mimeType).toBe("image/png");

    // Spoofed executable disguised as .pdf
    expect(() =>
      validateUploadedFile(Buffer.from("MZ\x90\x00not-a-pdf"), "evil.pdf", "application/pdf")
    ).toThrow(ValidationError);

    // Oversized (> 15 MB)
    const oversized = Buffer.alloc(15 * 1024 * 1024 + 10, 0x25);
    expect(() => validateUploadedFile(oversized, "huge.pdf")).toThrow(ValidationError);
  });

  it("validates AI extraction JSON strictly against DocumentExtractionSchema", () => {
    const validPayload = {
      documentType: { value: "INSURANCE", sourceText: "Auto Policy", confidence: 0.95, verificationStatus: "UNVERIFIED" },
      documentTitle: { value: "Vehicle Insurance 2026", sourceText: "Vehicle Insurance", confidence: 0.92, verificationStatus: "UNVERIFIED" },
      issuingOrganization: { value: "Acme Mutual", sourceText: "Acme Mutual", confidence: 0.9, verificationStatus: "UNVERIFIED" },
      partiesInvolved: { value: ["Alex Carter"], sourceText: "Insured: Alex Carter", confidence: 0.88, verificationStatus: "UNVERIFIED" },
      referenceNumber: { value: "POL-88412", sourceText: "Policy #POL-88412", confidence: 0.94, verificationStatus: "UNVERIFIED" },
      startDate: { value: "2026-01-01", sourceText: "Effective 2026-01-01", confidence: 0.91, verificationStatus: "UNVERIFIED" },
      expiryDate: { value: "2027-01-01", sourceText: "Expires 2027-01-01", confidence: 0.93, verificationStatus: "UNVERIFIED" },
      renewalDate: { value: "2027-01-01", sourceText: null, confidence: 0.7, verificationStatus: "UNVERIFIED" },
      noticePeriodDays: { value: 30, sourceText: "30 days written notice", confidence: 0.85, verificationStatus: "UNVERIFIED" },
      autoRenewal: { value: { enabled: true, conditions: "Renews annually" }, sourceText: "Renews annually", confidence: 0.89, verificationStatus: "UNVERIFIED" },
      importantObligations: { value: ["Maintain coverage"], sourceText: "Maintain coverage", confidence: 0.8, verificationStatus: "UNVERIFIED" },
      ambiguitiesOrWarnings: [],
    };

    expect(DocumentExtractionSchema.safeParse(validPayload).success).toBe(true);

    // Invalid non-ISO date must be rejected
    const invalidPayload = {
      ...validPayload,
      expiryDate: { value: "01/01/2027", sourceText: null, confidence: 0.9, verificationStatus: "UNVERIFIED" },
    };
    expect(DocumentExtractionSchema.safeParse(invalidPayload).success).toBe(false);
  });

  it("calculates deadlines and reminders deterministically without rollover bugs", () => {
    expect(() => parseIsoDateStrict("2026-02-30")).toThrow(ValidationError);

    const drafts = deriveDeadlinesFromVerifiedFields({
      documentTitle: "Vendor Agreement",
      expiryDate: "2027-01-31",
      renewalDate: "2027-01-31",
      noticePeriodDays: 30,
      autoRenewalEnabled: true,
    });

    expect(drafts).toHaveLength(3);
    const notice = drafts.find((d) => d.type === "CANCELLATION_NOTICE");
    expect(notice?.dueDate.toISOString().slice(0, 10)).toBe("2027-01-01");

    const reminders = calculateReminderSchedules(notice!.dueDate, [30, 7, 1]);
    expect(reminders.map((r) => r.daysBefore)).toEqual([30, 7, 1]);
    expect(reminders[0].scheduledFor.toISOString().slice(0, 10)).toBe("2026-12-02");
  });

  it("uploads, versions, enforces download isolation, approves extraction into deadlines, and deletes", async () => {
    const owner = await registerUser({
      name: "Doc Owner",
      email: `doc-owner-${Date.now()}@duepilot.test`,
      password: "Password1234!",
      timezone: "UTC",
    });
    const outsider = await registerUser({
      name: "Doc Outsider",
      email: `doc-outsider-${Date.now()}@duepilot.test`,
      password: "Password1234!",
      timezone: "UTC",
    });
    createdUserIds.push(owner.id, outsider.id);

    const ws = await createWorkspace(owner.id, {
      name: "Contract Vault",
      type: WorkspaceType.BUSINESS,
    });
    createdWorkspaceIds.push(ws.id);

    const doc = await uploadDocument(owner.id, ws.id, {
      buffer: VALID_PDF_BUFFER,
      fileName: "Vendor_Contract.pdf",
      declaredMime: "application/pdf",
      category: DocumentCategory.CONTRACT,
      skipAi: true,
    });

    expect(doc.versions).toHaveLength(1);
    expect(doc.versions[0].versionNumber).toBe(1);

    // Duplicate upload in same workspace must conflict
    await expect(
      uploadDocument(owner.id, ws.id, {
        buffer: VALID_PDF_BUFFER,
        fileName: "Vendor_Contract_Copy.pdf",
        declaredMime: "application/pdf",
        skipAi: true,
      })
    ).rejects.toThrow(ConflictError);

    // Upload new version v2
    const updatedDoc = await uploadDocumentVersion(owner.id, ws.id, doc.id, {
      buffer: VALID_PNG_BUFFER,
      fileName: "Vendor_Contract_v2.png",
      declaredMime: "image/png",
      skipAi: true,
    });
    expect(updatedDoc.versions).toHaveLength(2);
    expect(updatedDoc.versions[0].versionNumber).toBe(2);

    // Outsider cannot request signed download URL
    await expect(getDocumentDownloadUrl(outsider.id, ws.id, doc.id)).rejects.toThrow(
      ForbiddenError
    );

    // Owner gets signed URL
    const dl = await getDocumentDownloadUrl(owner.id, ws.id, doc.id);
    expect(dl.url).toContain("token=");

    // Approve extraction -> creates deterministic deadlines & reminders
    const extId = updatedDoc.versions[0].extraction!.id;
    const approval = await approveExtraction(owner.id, ws.id, extId, {
      documentTitle: "Vendor Contract 2027",
      category: DocumentCategory.CONTRACT,
      expiryDate: "2027-06-30",
      renewalDate: "2027-06-30",
      noticePeriodDays: 30,
      autoRenewalEnabled: true,
      createDeadlines: true,
    });

    expect(approval.deadlines).toHaveLength(3);

    // Delete document cancels pending reminders
    await deleteDocument(owner.id, ws.id, doc.id);
    const pendingCount = await prisma.reminder.count({
      where: {
        deadlineId: { in: approval.deadlines.map((d) => d.id) },
        status: "PENDING",
      },
    });
    expect(pendingCount).toBe(0);
  });
});
