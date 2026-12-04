import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { handleApiError, ValidationError } from "@/lib/errors/app-error";
import { uploadDocumentVersion } from "@/services/document.service";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string; docId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { workspaceId, docId } = await context.params;

    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new ValidationError("A PDF, JPG, or PNG file is required");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const document = await uploadDocumentVersion(user.id, workspaceId, docId, {
      buffer,
      fileName: file.name,
      declaredMime: file.type || undefined,
    });

    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
