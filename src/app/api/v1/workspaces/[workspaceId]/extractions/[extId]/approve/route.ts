import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/lib/errors/app-error";
import { approveExtraction } from "@/services/extraction.service";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string; extId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { workspaceId, extId } = await context.params;
    const body = await req.json();
    const result = await approveExtraction(user.id, workspaceId, extId, body);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
