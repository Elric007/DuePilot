import { NextRequest, NextResponse } from "next/server";
import { DocumentCategory, DocumentStatus } from "@prisma/client";
import { requireSessionUser } from "@/lib/auth/session";
import { handleApiError, ValidationError } from "@/lib/errors/app-error";
import { listDocuments, uploadDocument } from "@/services/document.service";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { workspaceId } = await context.params;
    const sp = req.nextUrl.searchParams;

    const q = sp.get("q") ?? undefined;
    const categoryParam = sp.get("category");
    const statusParam = sp.get("status");
    const page = Number(sp.get("page") ?? "1") || 1;
    const pageSize = Number(sp.get("pageSize") ?? "20") || 20;

    const category =
      categoryParam && categoryParam in DocumentCategory
        ? (categoryParam as DocumentCategory)
        : undefined;
    const status =
      statusParam && statusParam in DocumentStatus
        ? (statusParam as DocumentStatus)
        : undefined;

    const result = await listDocuments(user.id, workspaceId, {
      q,
      category,
      status,
      page,
      pageSize,
    });
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { workspaceId } = await context.params;

    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new ValidationError("A PDF, JPG, or PNG file is required");
    }

    const title = formData.get("title");
    const categoryRaw = formData.get("category");
    const forceDuplicate = formData.get("forceDuplicate") === "true";

    const category =
      typeof categoryRaw === "string" && categoryRaw in DocumentCategory
        ? (categoryRaw as DocumentCategory)
        : DocumentCategory.OTHER;

    const buffer = Buffer.from(await file.arrayBuffer());
    const document = await uploadDocument(user.id, workspaceId, {
      buffer,
      fileName: file.name,
      declaredMime: file.type || undefined,
      title: typeof title === "string" ? title : undefined,
      category,
      forceDuplicate,
    });

    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
