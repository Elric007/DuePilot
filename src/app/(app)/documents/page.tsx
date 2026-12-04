import { DocumentCategory, DocumentStatus } from "@prisma/client";
import { getActiveWorkspaceContext } from "@/lib/workspace-context";
import { listDocuments } from "@/services/document.service";
import { DocumentsLibraryClient } from "@/components/documents/documents-library-client";

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; status?: string; upload?: string }>;
}) {
  const { user, activeWorkspace } = await getActiveWorkspaceContext();
  const sp = await searchParams;

  const category =
    sp.category && sp.category in DocumentCategory
      ? (sp.category as DocumentCategory)
      : undefined;
  const status =
    sp.status && sp.status in DocumentStatus
      ? (sp.status as DocumentStatus)
      : undefined;

  const result = await listDocuments(user.id, activeWorkspace.id, {
    q: sp.q,
    category,
    status,
  });

  return (
    <DocumentsLibraryClient
      workspaceId={activeWorkspace.id}
      documents={result.items.map((d) => ({
        id: d.id,
        title: d.title,
        category: d.category,
        status: d.status,
        createdAt: d.createdAt.toISOString(),
        uploadedBy: d.uploadedBy,
        versions: d.versions.map((v) => ({
          fileName: v.fileName,
          mimeType: v.mimeType,
          fileSizeBytes: v.fileSizeBytes,
          versionNumber: v.versionNumber,
        })),
        _count: d._count,
      }))}
      initialQuery={sp.q ?? ""}
      initialCategory={sp.category ?? ""}
      initialStatus={sp.status ?? ""}
      openUploadByDefault={sp.upload === "1"}
    />
  );
}
