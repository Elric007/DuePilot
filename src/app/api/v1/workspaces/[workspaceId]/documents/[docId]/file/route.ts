import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { ForbiddenError, handleApiError, NotFoundError } from "@/lib/errors/app-error";
import { prisma } from "@/lib/db/prisma";
import { getPrivateObjectBytes, verifyLocalDownloadToken } from "@/lib/storage/storage";
import { assertWorkspaceMember } from "@/services/workspace.service";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string; docId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { workspaceId, docId } = await context.params;
    await assertWorkspaceMember(user.id, workspaceId);

    const token = req.nextUrl.searchParams.get("token") ?? "";
    const versionId = req.nextUrl.searchParams.get("versionId") ?? "";

    const version = await prisma.documentVersion.findFirst({
      where: {
        id: versionId,
        documentId: docId,
        document: { workspaceId, deletedAt: null },
      },
    });

    if (!version) {
      throw new NotFoundError("Document version not found");
    }

    if (!verifyLocalDownloadToken(token, version.storagePath)) {
      throw new ForbiddenError("Signed download token is invalid or expired");
    }

    const bytes = await getPrivateObjectBytes(version.storagePath);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": version.mimeType,
        "Content-Disposition": `inline; filename="${version.fileName}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
