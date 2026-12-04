import { z } from "zod";

export const VerificationStatusSchema = z.enum([
  "UNVERIFIED",
  "CONFIRMED",
  "EDITED",
  "REJECTED",
]);

export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;

const ExtractedField = <T extends z.ZodTypeAny>(valueSchema: T) =>
  z.object({
    value: valueSchema.nullable(),
    sourceText: z.string().max(500).nullable(),
    confidence: z.number().min(0).max(1),
    verificationStatus: VerificationStatusSchema.default("UNVERIFIED"),
  });

const IsoDateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD");

export const DocumentExtractionSchema = z.object({
  documentType: ExtractedField(
    z.enum([
      "INSURANCE",
      "LEASE",
      "CONTRACT",
      "WARRANTY",
      "TAX",
      "COMPLIANCE",
      "RECEIPT",
      "OTHER",
    ])
  ),
  documentTitle: ExtractedField(z.string().min(1).max(200)),
  issuingOrganization: ExtractedField(z.string().max(200)),
  partiesInvolved: ExtractedField(z.array(z.string().max(150))),
  referenceNumber: ExtractedField(z.string().max(100)),
  startDate: ExtractedField(IsoDateStringSchema),
  expiryDate: ExtractedField(IsoDateStringSchema),
  renewalDate: ExtractedField(IsoDateStringSchema),
  noticePeriodDays: ExtractedField(z.number().int().min(0).max(3650)),
  autoRenewal: ExtractedField(
    z.object({
      enabled: z.boolean(),
      conditions: z.string().max(500).nullable(),
    })
  ),
  importantObligations: ExtractedField(z.array(z.string().max(400))),
  ambiguitiesOrWarnings: z.array(z.string().max(300)).default([]),
});

export type DocumentExtractionPayload = z.infer<typeof DocumentExtractionSchema>;

/**
 * JSON Schema passed to Gemini `responseJsonSchema` so model output conforms strictly.
 */
const fieldJsonSchema = (valueSchema: Record<string, unknown>) => ({
  type: "object",
  properties: {
    value: { ...valueSchema, nullable: true },
    sourceText: { type: "string", nullable: true },
    confidence: { type: "number" },
    verificationStatus: { type: "string", enum: ["UNVERIFIED"] },
  },
  required: ["value", "sourceText", "confidence", "verificationStatus"],
});

export const GEMINI_EXTRACTION_JSON_SCHEMA = {
  type: "object",
  properties: {
    documentType: fieldJsonSchema({
      type: "string",
      enum: ["INSURANCE", "LEASE", "CONTRACT", "WARRANTY", "TAX", "COMPLIANCE", "RECEIPT", "OTHER"],
    }),
    documentTitle: fieldJsonSchema({ type: "string" }),
    issuingOrganization: fieldJsonSchema({ type: "string" }),
    partiesInvolved: fieldJsonSchema({ type: "array", items: { type: "string" } }),
    referenceNumber: fieldJsonSchema({ type: "string" }),
    startDate: fieldJsonSchema({ type: "string", description: "YYYY-MM-DD format or null" }),
    expiryDate: fieldJsonSchema({ type: "string", description: "YYYY-MM-DD format or null" }),
    renewalDate: fieldJsonSchema({ type: "string", description: "YYYY-MM-DD format or null" }),
    noticePeriodDays: fieldJsonSchema({ type: "integer" }),
    autoRenewal: fieldJsonSchema({
      type: "object",
      properties: {
        enabled: { type: "boolean" },
        conditions: { type: "string", nullable: true },
      },
      required: ["enabled", "conditions"],
    }),
    importantObligations: fieldJsonSchema({ type: "array", items: { type: "string" } }),
    ambiguitiesOrWarnings: { type: "array", items: { type: "string" } },
  },
  required: [
    "documentType",
    "documentTitle",
    "issuingOrganization",
    "partiesInvolved",
    "referenceNumber",
    "startDate",
    "expiryDate",
    "renewalDate",
    "noticePeriodDays",
    "autoRenewal",
    "importantObligations",
    "ambiguitiesOrWarnings",
  ],
};
