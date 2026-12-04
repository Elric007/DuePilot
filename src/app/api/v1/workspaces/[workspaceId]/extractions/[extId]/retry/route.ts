import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/lib/errors/app-error";
import { retryExtraction } from "@/services/extraction.service";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ workspaceId: string; extId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { workspaceId, extId } = await context.params;
    const result = await retryExtraction(user.id, workspaceId, extId);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
