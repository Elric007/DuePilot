import { redirect } from "next/navigation";
import { getActiveWorkspaceContext } from "@/lib/workspace-context";
import { getDocumentDetails, getDocumentDownloadUrl } from "@/services/document.service";
import { ExtractionReviewClient } from "@/components/documents/extraction-review-client";
import type { DocumentExtractionPayload } from "@/lib/ai/extraction-schema";

export default async function ExtractionReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user, activeWorkspace } = await getActiveWorkspaceContext();
  const { id } = await params;

  const doc = await getDocumentDetails(user.id, activeWorkspace.id, id);
  const latestVersion = doc.versions[0];
  if (!latestVersion || !latestVersion.extraction) {
    redirect(`/documents/${doc.id}`);
  }

  const download = await getDocumentDownloadUrl(
    user.id,
    activeWorkspace.id,
    doc.id,
    latestVersion.id
  );

  return (
    <ExtractionReviewClient
      workspaceId={activeWorkspace.id}
      documentId={doc.id}
      documentTitle={doc.title}
      documentCategory={doc.category}
      extractionId={latestVersion.extraction.id}
      extractionStatus={latestVersion.extraction.status}
      extractionError={latestVersion.extraction.errorMessage}
      overallConfidence={latestVersion.extraction.overallConfidence}
      structuredFields={
        (latestVersion.extraction.structuredFields as unknown as DocumentExtractionPayload) ??
        null
      }
      previewUrl={download.url}
      mimeType={latestVersion.mimeType}
      fileName={latestVersion.fileName}
    />
  );
}
