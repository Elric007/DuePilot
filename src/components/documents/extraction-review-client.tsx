"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, CheckCircle2, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusPill } from "@/components/ui/status-pill";
import type { DocumentExtractionPayload } from "@/lib/ai/extraction-schema";

interface ExtractionReviewClientProps {
  workspaceId: string;
  documentId: string;
  documentTitle: string;
  documentCategory: string;
  extractionId: string;
  extractionStatus: string;
  extractionError: string | null;
  overallConfidence: number | null;
  structuredFields: DocumentExtractionPayload | null;
  previewUrl: string;
  mimeType: string;
  fileName: string;
}

export function ExtractionReviewClient({
  workspaceId,
  documentId,
  documentTitle,
  documentCategory,
  extractionId,
  extractionStatus,
  extractionError,
  overallConfidence,
  structuredFields,
  previewUrl,
  mimeType,
  fileName,
}: ExtractionReviewClientProps) {
  const router = useRouter();
  const [title, setTitle] = React.useState(
    structuredFields?.documentTitle.value ?? documentTitle
  );
  const [category, setCategory] = React.useState(
    structuredFields?.documentType.value ?? documentCategory
  );
  const [expiryDate, setExpiryDate] = React.useState(
    structuredFields?.expiryDate.value ?? ""
  );
  const [renewalDate, setRenewalDate] = React.useState(
    structuredFields?.renewalDate.value ?? ""
  );
  const [noticePeriodDays, setNoticePeriodDays] = React.useState(
    structuredFields?.noticePeriodDays.value != null
      ? String(structuredFields.noticePeriodDays.value)
      : ""
  );
  const [autoRenewalEnabled, setAutoRenewalEnabled] = React.useState(
    structuredFields?.autoRenewal.value?.enabled ?? false
  );
  const [createDeadlines, setCreateDeadlines] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [retrying, setRetrying] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleRetry() {
    setRetrying(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/v1/workspaces/${workspaceId}/extractions/${extractionId}/retry`,
        { method: "POST" }
      );
      if (!res.ok) {
        const data = await res.json();
        setError(data?.error?.message ?? "Retry failed.");
      }
      setRetrying(false);
      router.refresh();
    } catch {
      setError("Network error retrying extraction.");
      setRetrying(false);
    }
  }

  async function handleApprove(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/v1/workspaces/${workspaceId}/extractions/${extractionId}/approve`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            documentTitle: title,
            category,
            expiryDate: expiryDate.trim() || null,
            renewalDate: renewalDate.trim() || null,
            noticePeriodDays: noticePeriodDays.trim()
              ? Number(noticePeriodDays)
              : null,
            autoRenewalEnabled,
            createDeadlines,
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Approval failed.");
        setSubmitting(false);
        return;
      }

      router.push(`/documents/${documentId}`);
      router.refresh();
    } catch {
      setError("Network error approving extraction.");
      setSubmitting(false);
    }
  }

  const warnings = structuredFields?.ambiguitiesOrWarnings ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link
            href={`/documents/${documentId}`}
            className="inline-flex items-center gap-1.5 text-xs text-[#5C655E] hover:text-[#141A15] mb-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to document
          </Link>
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 text-[#1F4529]" />
            <h1 className="text-xl font-semibold tracking-tight text-[#141A15]">
              AI Extraction Review
            </h1>
            {overallConfidence !== null && (
              <StatusPill tone={overallConfidence >= 0.75 ? "sage" : "amber"}>
                {Math.round(overallConfidence * 100)}% confidence
              </StatusPill>
            )}
          </div>
          <p className="text-xs text-[#5C655E] mt-0.5">
            Verify extracted fields before DuePilot creates authoritative deadlines.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleRetry}
          disabled={retrying}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${retrying ? "animate-spin" : ""}`} />
          {retrying ? "Re-running AI..." : "Re-run extraction"}
        </Button>
      </div>

      {extractionStatus === "FAILED" && (
        <div className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-xs text-[#991B1B]">
          <p className="font-semibold">AI extraction failed</p>
          <p className="mt-1">{extractionError ?? "Unable to extract fields automatically."}</p>
          <p className="mt-1 text-[#5C655E]">
            You can retry extraction above or manually enter the verified details below.
          </p>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="rounded-xl border border-[#F3DEC0] bg-[#FEF3E2] p-4 text-xs text-[#9A4D10]">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4" />
            Ambiguities detected — please verify carefully
          </div>
          <ul className="mt-1.5 list-disc pl-5 space-y-0.5">
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Document Preview */}
        <div className="lg:col-span-6 rounded-xl border border-[#E5E7E2] bg-white overflow-hidden flex flex-col min-h-[520px]">
          <div className="border-b border-[#E5E7E2] bg-[#F7F8F5] px-4 py-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-[#141A15] truncate">{fileName}</span>
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-[#1F4529] hover:underline"
            >
              Open original
            </a>
          </div>
          <div className="flex-1 bg-[#F3F5F1] flex items-center justify-center">
            {mimeType === "application/pdf" ? (
              <iframe
                src={previewUrl}
                title={fileName}
                className="w-full h-[540px] border-0"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt={fileName}
                className="max-h-[540px] w-auto object-contain p-4"
              />
            )}
          </div>
        </div>

        {/* Right: Editable Verified Form */}
        <form
          onSubmit={handleApprove}
          className="lg:col-span-6 rounded-xl border border-[#E5E7E2] bg-white p-5 space-y-4"
        >
          {error && (
            <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-[#141A15]">Document title</label>
              {structuredFields?.documentTitle.sourceText && (
                <span className="text-[11px] text-[#7C857E] truncate max-w-[220px]">
                  Source: &ldquo;{structuredFields.documentTitle.sourceText}&rdquo;
                </span>
              )}
            </div>
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#141A15]">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-9 w-full rounded-lg border border-[#E5E7E2] bg-white px-3 text-sm text-[#141A15]"
            >
              {[
                "INSURANCE",
                "LEASE",
                "CONTRACT",
                "WARRANTY",
                "TAX",
                "COMPLIANCE",
                "RECEIPT",
                "OTHER",
              ].map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0) + c.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#141A15]">
                Expiry date (YYYY-MM-DD)
              </label>
              <Input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
              {structuredFields?.expiryDate.sourceText && (
                <p className="text-[11px] text-[#7C857E]">
                  Evidence: &ldquo;{structuredFields.expiryDate.sourceText}&rdquo;
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#141A15]">
                Renewal date (YYYY-MM-DD)
              </label>
              <Input
                type="date"
                value={renewalDate}
                onChange={(e) => setRenewalDate(e.target.value)}
              />
              {structuredFields?.renewalDate.sourceText && (
                <p className="text-[11px] text-[#7C857E]">
                  Evidence: &ldquo;{structuredFields.renewalDate.sourceText}&rdquo;
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#141A15]">
                Notice period (days)
              </label>
              <Input
                type="number"
                min={0}
                max={3650}
                placeholder="e.g. 30"
                value={noticePeriodDays}
                onChange={(e) => setNoticePeriodDays(e.target.value)}
              />
            </div>

            <label className="flex items-center gap-2 h-9 text-xs text-[#141A15] cursor-pointer">
              <input
                type="checkbox"
                checked={autoRenewalEnabled}
                onChange={(e) => setAutoRenewalEnabled(e.target.checked)}
                className="rounded border-[#D4D8D0] text-[#1F4529]"
              />
              Auto-renewal enabled
            </label>
          </div>

          {structuredFields?.importantObligations.value &&
            structuredFields.importantObligations.value.length > 0 && (
              <div className="rounded-lg border border-[#E5E7E2] bg-[#F7F8F5] p-3">
                <p className="text-xs font-medium text-[#141A15] mb-1">
                  Extracted obligations
                </p>
                <ul className="list-disc pl-4 space-y-1 text-xs text-[#5C655E]">
                  {structuredFields.importantObligations.value.map((ob, idx) => (
                    <li key={idx}>{ob}</li>
                  ))}
                </ul>
              </div>
            )}

          <label className="flex items-center gap-2 pt-2 border-t border-[#E5E7E2] text-xs font-medium text-[#141A15] cursor-pointer">
            <input
              type="checkbox"
              checked={createDeadlines}
              onChange={(e) => setCreateDeadlines(e.target.checked)}
              className="rounded border-[#D4D8D0] text-[#1F4529]"
            />
            Automatically calculate &amp; create deadlines from these verified dates
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="submit" disabled={submitting}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              {submitting ? "Approving..." : "Approve & create deadlines"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
