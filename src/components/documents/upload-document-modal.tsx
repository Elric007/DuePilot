"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FileUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const CATEGORIES = [
  "INSURANCE",
  "LEASE",
  "CONTRACT",
  "WARRANTY",
  "TAX",
  "COMPLIANCE",
  "RECEIPT",
  "OTHER",
] as const;

interface UploadDocumentModalProps {
  workspaceId: string;
  open: boolean;
  onClose: () => void;
}

export function UploadDocumentModal({
  workspaceId,
  open,
  onClose,
}: UploadDocumentModalProps) {
  const router = useRouter();
  const [file, setFile] = React.useState<File | null>(null);
  const [title, setTitle] = React.useState("");
  const [category, setCategory] = React.useState<string>("OTHER");
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [isDuplicateConflict, setIsDuplicateConflict] = React.useState(false);

  if (!open) return null;

  async function submitUpload(forceDuplicate = false) {
    if (!file) {
      setError("Please select a PDF, JPG, or PNG file.");
      return;
    }

    setError(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      if (title.trim()) formData.append("title", title.trim());
      formData.append("category", category);
      if (forceDuplicate) formData.append("forceDuplicate", "true");

      const res = await fetch(`/api/v1/workspaces/${workspaceId}/documents`, {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409) {
          setIsDuplicateConflict(true);
        }
        setError(data?.error?.message ?? "Upload failed.");
        setUploading(false);
        return;
      }

      setUploading(false);
      setFile(null);
      setTitle("");
      setIsDuplicateConflict(false);
      onClose();
      router.push(`/documents/${data.document.id}/review`);
      router.refresh();
    } catch {
      setError("Network error while uploading document.");
      setUploading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="w-full max-w-lg rounded-xl border border-[#E5E7E2] bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#141A15]">Upload document</h2>
            <p className="text-xs text-[#5C655E]">
              PDF, JPG, or PNG up to 15 MB. Stored privately.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#7C857E] hover:bg-[#F3F5F1]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitUpload(false);
          }}
          className="space-y-4"
        >
          {error && (
            <div className="rounded-lg border border-[#F3DEC0] bg-[#FEF3E2] px-3 py-2 text-xs text-[#9A4D10]">
              <p>{error}</p>
              {isDuplicateConflict && (
                <button
                  type="button"
                  onClick={() => submitUpload(true)}
                  className="mt-1.5 font-semibold underline cursor-pointer"
                >
                  Upload anyway as a separate document
                </button>
              )}
            </div>
          )}

          <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D4D8D0] bg-[#F7F8F5] px-4 py-8 text-center cursor-pointer hover:bg-[#F3F5F1] transition-colors">
            <FileUp className="h-6 w-6 text-[#1F4529] mb-2" />
            <span className="text-xs font-medium text-[#141A15]">
              {file ? file.name : "Click to choose a PDF, JPG, or PNG"}
            </span>
            <span className="text-[11px] text-[#7C857E] mt-1">
              {file
                ? `${(file.size / 1024 / 1024).toFixed(2)} MB`
                : "Max file size 15 MB"}
            </span>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              className="hidden"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setIsDuplicateConflict(false);
                setError(null);
              }}
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#141A15]">
                Document title (optional)
              </label>
              <Input
                placeholder="e.g. Office Lease 2026"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#141A15]">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#E5E7E2] bg-white px-3 text-sm text-[#141A15] focus:outline-none focus:border-[#1F4529]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.charAt(0) + c.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={uploading || !file}>
              {uploading ? "Uploading & analyzing..." : "Upload & extract"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
