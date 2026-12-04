"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Download, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DocumentActionsClientProps {
  workspaceId: string;
  documentId: string;
}

export function DocumentActionsClient({
  workspaceId,
  documentId,
}: DocumentActionsClientProps) {
  const router = useRouter();
  const [downloading, setDownloading] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [uploadingVersion, setUploadingVersion] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  async function handleDownload() {
    setDownloading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/v1/workspaces/${workspaceId}/documents/${documentId}/download`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Failed to generate signed URL");
        setDownloading(false);
        return;
      }
      window.open(data.url, "_blank", "noopener,noreferrer");
      setDownloading(false);
    } catch {
      setError("Network error generating download link");
      setDownloading(false);
    }
  }

  async function handleNewVersion(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVersion(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(
        `/api/v1/workspaces/${workspaceId}/documents/${documentId}/versions`,
        { method: "POST", body: formData }
      );
      if (!res.ok) {
        const data = await res.json();
        setError(data?.error?.message ?? "Failed to upload version");
        setUploadingVersion(false);
        return;
      }
      setUploadingVersion(false);
      router.push(`/documents/${documentId}/review`);
      router.refresh();
    } catch {
      setError("Network error uploading new version");
      setUploadingVersion(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Delete this document and cancel its pending reminders?")) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/v1/workspaces/${workspaceId}/documents/${documentId}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const data = await res.json();
        setError(data?.error?.message ?? "Failed to delete document");
        setDeleting(false);
        return;
      }
      router.push("/documents");
      router.refresh();
    } catch {
      setError("Network error deleting document");
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={handleDownload} disabled={downloading}>
          <Download className="h-3.5 w-3.5" />
          {downloading ? "Preparing..." : "Download"}
        </Button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          className="hidden"
          onChange={handleNewVersion}
        />
        <Button
          variant="secondary"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadingVersion}
        >
          <Upload className="h-3.5 w-3.5" />
          {uploadingVersion ? "Uploading..." : "New version"}
        </Button>

        <Button variant="danger" size="sm" onClick={handleDelete} disabled={deleting}>
          <Trash2 className="h-3.5 w-3.5" />
          {deleting ? "Deleting..." : "Delete"}
        </Button>
      </div>
      {error && <p className="text-xs text-[#991B1B]">{error}</p>}
    </div>
  );
}
