import Link from "next/link";
import { ArrowLeft, Calendar, FileText, Sparkles } from "lucide-react";
import { getActiveWorkspaceContext } from "@/lib/workspace-context";
import { getDocumentDetails } from "@/services/document.service";
import { StatusPill } from "@/components/ui/status-pill";
import { DocumentActionsClient } from "@/components/documents/document-actions-client";

export default async function DocumentDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user, activeWorkspace } = await getActiveWorkspaceContext();
  const { id } = await params;
  const doc = await getDocumentDetails(user.id, activeWorkspace.id, id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/documents"
            className="inline-flex items-center gap-1.5 text-xs text-[#5C655E] hover:text-[#141A15] mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to documents
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold tracking-tight text-[#141A15]">
              {doc.title}
            </h1>
            {doc.status === "VERIFIED" ? (
              <StatusPill tone="sage">Verified</StatusPill>
            ) : doc.status === "NEEDS_REVIEW" ? (
              <StatusPill tone="amber">Needs review</StatusPill>
            ) : doc.status === "FAILED" ? (
              <StatusPill tone="danger">Failed</StatusPill>
            ) : (
              <StatusPill tone="neutral">{doc.status.toLowerCase()}</StatusPill>
            )}
          </div>
          <p className="text-xs text-[#5C655E] mt-1">
            {doc.category} · Uploaded by {doc.uploadedBy.name}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(doc.status === "NEEDS_REVIEW" || doc.status === "FAILED") && (
            <Link
              href={`/documents/${doc.id}/review`}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1F4529] px-3 text-xs font-medium text-white hover:bg-[#17351F]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Review extraction
            </Link>
          )}
          <DocumentActionsClient workspaceId={activeWorkspace.id} documentId={doc.id} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Version History */}
        <section className="lg:col-span-7 rounded-xl border border-[#E5E7E2] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#141A15] mb-3">Version history</h2>
          <div className="divide-y divide-[#E5E7E2]">
            {doc.versions.map((v) => (
              <div key={v.id} className="flex items-center justify-between py-3 gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E5E7E2] bg-[#F7F8F5] text-xs font-mono font-medium text-[#141A15]">
                    v{v.versionNumber}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[#141A15]">
                      {v.fileName}
                    </p>
                    <p className="text-[11px] text-[#7C857E] tabular-nums">
                      {(v.fileSizeBytes / 1024).toFixed(1)} KB ·{" "}
                      {v.createdAt.toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>
                <StatusPill
                  tone={
                    v.extraction?.status === "APPROVED"
                      ? "sage"
                      : v.extraction?.status === "FAILED"
                      ? "danger"
                      : "amber"
                  }
                >
                  {v.extraction?.status ?? "PENDING"}
                </StatusPill>
              </div>
            ))}
          </div>
        </section>

        {/* Linked Deadlines */}
        <section className="lg:col-span-5 rounded-xl border border-[#E5E7E2] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#141A15] mb-3">Linked deadlines</h2>
          {doc.deadlines.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#7C857E] border-t border-dashed border-[#E5E7E2]">
              <FileText className="mx-auto h-5 w-5 mb-1.5" />
              No deadlines created from this document yet.
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7E2]">
              {doc.deadlines.map((dl) => (
                <div key={dl.id} className="py-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-[#141A15]">{dl.title}</p>
                    <p className="text-[11px] text-[#7C857E]">{dl.type}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs text-[#5C655E] tabular-nums">
                    <Calendar className="h-3.5 w-3.5 text-[#7C857E]" />
                    {dl.dueDate.toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
