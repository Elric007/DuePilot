import type { DocumentExtractionPayload } from "@/lib/ai/extraction-schema";

export interface EvalSampleCase {
  id: string;
  fileName: string;
  rawTextSnippet: string;
  expected: {
    documentType: NonNullable<DocumentExtractionPayload["documentType"]["value"]>;
    expiryDate: string | null;
    renewalDate: string | null;
    noticePeriodDays: number | null;
    autoRenewalEnabled: boolean;
    expectsAmbiguityWarning: boolean;
  };
  simulatedGeminiOutput: DocumentExtractionPayload;
}

export const SAMPLE_DOCUMENT_EVAL_DATASET: EvalSampleCase[] = [
  {
    id: "eval-01-vehicle-insurance",
    fileName: "Vehicle_Insurance_2026.pdf",
    rawTextSnippet:
      "Acme Mutual Auto Policy #POL-88412. Coverage period: 2026-01-01 to 2026-12-12. Auto-renews annually unless canceled 15 days prior.",
    expected: {
      documentType: "INSURANCE",
      expiryDate: "2026-12-12",
      renewalDate: "2026-12-12",
      noticePeriodDays: 15,
      autoRenewalEnabled: true,
      expectsAmbiguityWarning: false,
    },
    simulatedGeminiOutput: {
      documentType: { value: "INSURANCE", sourceText: "Acme Mutual Auto Policy", confidence: 0.97, verificationStatus: "UNVERIFIED" },
      documentTitle: { value: "Vehicle Insurance Policy 2026", sourceText: "Auto Policy #POL-88412", confidence: 0.94, verificationStatus: "UNVERIFIED" },
      issuingOrganization: { value: "Acme Mutual", sourceText: "Acme Mutual", confidence: 0.96, verificationStatus: "UNVERIFIED" },
      partiesInvolved: { value: ["Alex Carter"], sourceText: "Insured: Alex Carter", confidence: 0.9, verificationStatus: "UNVERIFIED" },
      referenceNumber: { value: "POL-88412", sourceText: "#POL-88412", confidence: 0.98, verificationStatus: "UNVERIFIED" },
      startDate: { value: "2026-01-01", sourceText: "2026-01-01", confidence: 0.95, verificationStatus: "UNVERIFIED" },
      expiryDate: { value: "2026-12-12", sourceText: "to 2026-12-12", confidence: 0.96, verificationStatus: "UNVERIFIED" },
      renewalDate: { value: "2026-12-12", sourceText: "Auto-renews annually", confidence: 0.88, verificationStatus: "UNVERIFIED" },
      noticePeriodDays: { value: 15, sourceText: "canceled 15 days prior", confidence: 0.93, verificationStatus: "UNVERIFIED" },
      autoRenewal: { value: { enabled: true, conditions: "Auto-renews annually" }, sourceText: "Auto-renews annually", confidence: 0.94, verificationStatus: "UNVERIFIED" },
      importantObligations: { value: ["Provide 15 days written notice to cancel"], sourceText: "canceled 15 days prior", confidence: 0.91, verificationStatus: "UNVERIFIED" },
      ambiguitiesOrWarnings: [],
    },
  },
  {
    id: "eval-02-office-lease",
    fileName: "Office_Lease_Agreement.pdf",
    rawTextSnippet:
      "Commercial Lease Agreement for Suite 400. Term ends 2027-02-18. Tenant must give 60 days written notice before lease expiration.",
    expected: {
      documentType: "LEASE",
      expiryDate: "2027-02-18",
      renewalDate: null,
      noticePeriodDays: 60,
      autoRenewalEnabled: false,
      expectsAmbiguityWarning: false,
    },
    simulatedGeminiOutput: {
      documentType: { value: "LEASE", sourceText: "Commercial Lease Agreement", confidence: 0.98, verificationStatus: "UNVERIFIED" },
      documentTitle: { value: "Office Lease Agreement — Suite 400", sourceText: "Commercial Lease Agreement for Suite 400", confidence: 0.95, verificationStatus: "UNVERIFIED" },
      issuingOrganization: { value: "Harbor Properties LLC", sourceText: "Harbor Properties LLC", confidence: 0.92, verificationStatus: "UNVERIFIED" },
      partiesInvolved: { value: ["Harbor Properties LLC", "DuePilot Studio"], sourceText: "Landlord and Tenant", confidence: 0.89, verificationStatus: "UNVERIFIED" },
      referenceNumber: { value: "LEASE-400", sourceText: "Suite 400", confidence: 0.85, verificationStatus: "UNVERIFIED" },
      startDate: { value: "2025-02-18", sourceText: "2025-02-18", confidence: 0.93, verificationStatus: "UNVERIFIED" },
      expiryDate: { value: "2027-02-18", sourceText: "Term ends 2027-02-18", confidence: 0.97, verificationStatus: "UNVERIFIED" },
      renewalDate: { value: null, sourceText: null, confidence: 0.9, verificationStatus: "UNVERIFIED" },
      noticePeriodDays: { value: 60, sourceText: "60 days written notice", confidence: 0.96, verificationStatus: "UNVERIFIED" },
      autoRenewal: { value: { enabled: false, conditions: null }, sourceText: null, confidence: 0.91, verificationStatus: "UNVERIFIED" },
      importantObligations: { value: ["Deliver 60 days written notice prior to vacating"], sourceText: "60 days written notice", confidence: 0.94, verificationStatus: "UNVERIFIED" },
      ambiguitiesOrWarnings: [],
    },
  },
  {
    id: "eval-03-warranty-receipt",
    fileName: "MacBook_Receipt.png",
    rawTextSnippet:
      "Apple Store Receipt. MacBook Pro 14. Purchased 2026-01-04. 1-Year Limited Warranty expires 2027-01-04.",
    expected: {
      documentType: "WARRANTY",
      expiryDate: "2027-01-04",
      renewalDate: null,
      noticePeriodDays: null,
      autoRenewalEnabled: false,
      expectsAmbiguityWarning: false,
    },
    simulatedGeminiOutput: {
      documentType: { value: "WARRANTY", sourceText: "1-Year Limited Warranty", confidence: 0.91, verificationStatus: "UNVERIFIED" },
      documentTitle: { value: "MacBook Pro 14 Warranty", sourceText: "MacBook Pro 14", confidence: 0.92, verificationStatus: "UNVERIFIED" },
      issuingOrganization: { value: "Apple Inc.", sourceText: "Apple Store", confidence: 0.96, verificationStatus: "UNVERIFIED" },
      partiesInvolved: { value: ["Alex Carter"], sourceText: "Customer", confidence: 0.85, verificationStatus: "UNVERIFIED" },
      referenceNumber: { value: "INV-99201", sourceText: "INV-99201", confidence: 0.89, verificationStatus: "UNVERIFIED" },
      startDate: { value: "2026-01-04", sourceText: "Purchased 2026-01-04", confidence: 0.95, verificationStatus: "UNVERIFIED" },
      expiryDate: { value: "2027-01-04", sourceText: "expires 2027-01-04", confidence: 0.94, verificationStatus: "UNVERIFIED" },
      renewalDate: { value: null, sourceText: null, confidence: 0.92, verificationStatus: "UNVERIFIED" },
      noticePeriodDays: { value: null, sourceText: null, confidence: 0.9, verificationStatus: "UNVERIFIED" },
      autoRenewal: { value: { enabled: false, conditions: null }, sourceText: null, confidence: 0.95, verificationStatus: "UNVERIFIED" },
      importantObligations: { value: ["Retain proof of purchase for warranty claims"], sourceText: "Apple Store Receipt", confidence: 0.82, verificationStatus: "UNVERIFIED" },
      ambiguitiesOrWarnings: [],
    },
  },
  {
    id: "eval-04-ambiguous-date-contract",
    fileName: "Vendor_Service_Ambiguous.pdf",
    rawTextSnippet:
      "Service Agreement. Effective until 04/05/2027. Automatically renews for 12 months unless 30 days notice is given.",
    expected: {
      documentType: "CONTRACT",
      expiryDate: null,
      renewalDate: null,
      noticePeriodDays: 30,
      autoRenewalEnabled: true,
      expectsAmbiguityWarning: true,
    },
    simulatedGeminiOutput: {
      documentType: { value: "CONTRACT", sourceText: "Service Agreement", confidence: 0.96, verificationStatus: "UNVERIFIED" },
      documentTitle: { value: "Vendor Service Agreement", sourceText: "Service Agreement", confidence: 0.93, verificationStatus: "UNVERIFIED" },
      issuingOrganization: { value: "Northstar Cloud", sourceText: "Northstar Cloud", confidence: 0.9, verificationStatus: "UNVERIFIED" },
      partiesInvolved: { value: ["Northstar Cloud", "Client"], sourceText: "Service Agreement", confidence: 0.86, verificationStatus: "UNVERIFIED" },
      referenceNumber: { value: null, sourceText: null, confidence: 0.8, verificationStatus: "UNVERIFIED" },
      startDate: { value: null, sourceText: null, confidence: 0.85, verificationStatus: "UNVERIFIED" },
      expiryDate: { value: null, sourceText: "04/05/2027", confidence: 0.45, verificationStatus: "UNVERIFIED" },
      renewalDate: { value: null, sourceText: "04/05/2027", confidence: 0.45, verificationStatus: "UNVERIFIED" },
      noticePeriodDays: { value: 30, sourceText: "30 days notice", confidence: 0.95, verificationStatus: "UNVERIFIED" },
      autoRenewal: { value: { enabled: true, conditions: "Automatically renews for 12 months" }, sourceText: "Automatically renews for 12 months", confidence: 0.94, verificationStatus: "UNVERIFIED" },
      importantObligations: { value: ["Send cancellation notice 30 days before renewal"], sourceText: "30 days notice", confidence: 0.92, verificationStatus: "UNVERIFIED" },
      ambiguitiesOrWarnings: [
        "Date '04/05/2027' is ambiguous (April 5 vs May 4); human verification required.",
      ],
    },
  },
];

export function evaluateExtractionDataset(cases: EvalSampleCase[]) {
  let totalChecks = 0;
  let passedChecks = 0;

  for (const item of cases) {
    const out = item.simulatedGeminiOutput;
    const checks = [
      out.documentType.value === item.expected.documentType,
      out.expiryDate.value === item.expected.expiryDate,
      out.renewalDate.value === item.expected.renewalDate,
      out.noticePeriodDays.value === item.expected.noticePeriodDays,
      out.autoRenewal.value?.enabled === item.expected.autoRenewalEnabled,
      (out.ambiguitiesOrWarnings.length > 0) === item.expected.expectsAmbiguityWarning,
    ];
    totalChecks += checks.length;
    passedChecks += checks.filter(Boolean).length;
  }

  return {
    totalCases: cases.length,
    totalChecks,
    passedChecks,
    accuracy: totalChecks === 0 ? 0 : passedChecks / totalChecks,
  };
}
