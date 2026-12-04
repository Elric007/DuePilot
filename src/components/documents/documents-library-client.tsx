"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Search, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/ui/status-pill";
import { UploadDocumentModal } from "./upload-document-modal";

export interface DocumentListItem {
  id: string;
  title: string;
  category: string;
  status: string;
  createdAt: string;
  uploadedBy: { id: string; name: string };
  versions: {
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    versionNumber: number;
  }[];
  _count: { versions: number; deadlines: number };
}

interface DocumentsLibraryClientProps {
  workspaceId: string;
  documents: DocumentListItem[];
  initialQuery: string;
  initialCategory: string;
  initialStatus: string;
  openUploadByDefault: boolean;
}

export function DocumentsLibraryClient({
  workspaceId,
  documents,
  initialQuery,
  initialCategory,
  initialStatus,
  openUploadByDefault,
}: DocumentsLibraryClientProps) {
  const router = useRouter();
  const [uploadOpen, setUploadOpen] = React.useState(openUploadByDefault);
  const [q, setQ] = React.useState(initialQuery);
  const [category, setCategory] = React.useState(initialCategory);
  const [status, setStatus] = React.useState(initialStatus);

  function applyFilters(nextQ: string, nextCat: string, nextStatus: string) {
    const params = new URLSearchParams();
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextCat) params.set("category", nextCat);
    if (nextStatus) params.set("status", nextStatus);
    router.push(`/documents${params.toString() ? `?${params.toString()}` : ""}`);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#141A15]">Documents</h1>
          <p className="text-sm text-[#5C655E] mt-0.5">
            Upload, verify, and manage private workspace documents.
          </p>
        </div>

        <Button onClick={() => setUploadOpen(true)}>
          <Upload className="h-3.5 w-3.5" />
          Upload document
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyFilters(q, category, status);
          }}
          className="relative flex-1"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7C857E]" />
          <input
            type="search"
            placeholder="Search by document title or filename..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-9 w-full rounded-lg border border-[#E5E7E2] bg-white pl-9 pr-3 text-xs text-[#141A15] placeholder:text-[#7C857E] focus:outline-none focus:border-[#1F4529]"
          />
        </form>

        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            applyFilters(q, e.target.value, status);
          }}
          className="h-9 rounded-lg border border-[#E5E7E2] bg-white px-3 text-xs text-[#141A15]"
        >
          <option value="">All categories</option>
          <option value="INSURANCE">Insurance</option>
          <option value="LEASE">Lease</option>
          <option value="CONTRACT">Contract</option>
          <option value="WARRANTY">Warranty</option>
          <option value="TAX">Tax</option>
          <option value="COMPLIANCE">Compliance</option>
          <option value="RECEIPT">Receipt</option>
          <option value="OTHER">Other</option>
        </select>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            applyFilters(q, category, e.target.value);
          }}
          className="h-9 rounded-lg border border-[#E5E7E2] bg-white px-3 text-xs text-[#141A15]"
        >
          <option value="">All statuses</option>
          <option value="NEEDS_REVIEW">Needs review</option>
          <option value="VERIFIED">Verified</option>
          <option value="PROCESSING">Processing</option>
          <option value="FAILED">Failed</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-[#E5E7E2] bg-white overflow-hidden">
        {documents.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="mx-auto h-7 w-7 text-[#7C857E] mb-2" />
            <p className="text-sm font-medium text-[#141A15]">No documents found</p>
            <p className="text-xs text-[#7C857E] mt-1">
              Upload a PDF, JPG, or PNG to extract deadlines with AI.
            </p>
            <Button className="mt-4" size="sm" onClick={() => setUploadOpen(true)}>
              <Upload className="h-3.5 w-3.5" />
              Upload document
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7E2] bg-[#F7F8F5] text-[11px] font-medium text-[#5C655E]">
                  <th className="py-2.5 px-4">Document</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4">Version</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Uploaded</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7E2] text-xs">
                {documents.map((doc) => {
                  const latest = doc.versions[0];
                  return (
                    <tr key={doc.id} className="hover:bg-[#F7F8F5]/70 transition-colors">
                      <td className="py-3 px-4">
                        <Link
                          href={`/documents/${doc.id}`}
                          className="font-medium text-[#141A15] hover:text-[#1F4529]"
                        >
                          {doc.title}
                        </Link>
                        {latest && (
                          <p className="text-[11px] text-[#7C857E] truncate max-w-[260px]">
                            {latest.fileName}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#5C655E]">
                        {doc.category.charAt(0) + doc.category.slice(1).toLowerCase()}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-[#5C655E]">
                        v{latest?.versionNumber ?? 1}
                      </td>
                      <td className="py-3 px-4">
                        {doc.status === "VERIFIED" ? (
                          <StatusPill tone="sage">Verified</StatusPill>
                        ) : doc.status === "NEEDS_REVIEW" ? (
                          <StatusPill tone="amber">Needs review</StatusPill>
                        ) : doc.status === "FAILED" ? (
                          <StatusPill tone="danger">Failed</StatusPill>
                        ) : (
                          <StatusPill tone="neutral">{doc.status.toLowerCase()}</StatusPill>
                        )}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-[#5C655E]">
                        {new Date(doc.createdAt).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                        {doc.status === "NEEDS_REVIEW" || doc.status === "FAILED" ? (
                          <Link
                            href={`/documents/${doc.id}/review`}
                            className="inline-flex h-7 items-center rounded-md bg-[#1F4529] px-2.5 text-[11px] font-medium text-white hover:bg-[#17351F]"
                          >
                            Review
                          </Link>
                        ) : null}
                        <Link
                          href={`/documents/${doc.id}`}
                          className="inline-flex h-7 items-center rounded-md border border-[#E5E7E2] bg-white px-2.5 text-[11px] font-medium text-[#141A15] hover:bg-[#F3F5F1]"
                        >
                          Details
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <UploadDocumentModal
        workspaceId={workspaceId}
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
      />
    </div>
  );
}
