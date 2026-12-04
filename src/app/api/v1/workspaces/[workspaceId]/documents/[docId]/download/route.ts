import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/lib/errors/app-error";
import { getDocumentDownloadUrl } from "@/services/document.service";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string; docId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { workspaceId, docId } = await context.params;
    const versionId = req.nextUrl.searchParams.get("versionId") ?? undefined;
    const result = await getDocumentDownloadUrl(user.id, workspaceId, docId, versionId);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
