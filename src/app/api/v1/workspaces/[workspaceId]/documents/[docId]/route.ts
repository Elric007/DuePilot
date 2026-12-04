import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/lib/errors/app-error";
import { deleteDocument, getDocumentDetails } from "@/services/document.service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ workspaceId: string; docId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { workspaceId, docId } = await context.params;
    const document = await getDocumentDetails(user.id, workspaceId, docId);
    return NextResponse.json({ document });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ workspaceId: string; docId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { workspaceId, docId } = await context.params;
    const result = await deleteDocument(user.id, workspaceId, docId);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
