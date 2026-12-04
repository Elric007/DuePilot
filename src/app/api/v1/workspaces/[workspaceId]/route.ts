import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/lib/errors/app-error";
import { getWorkspaceDetails, updateWorkspace } from "@/services/workspace.service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { workspaceId } = await context.params;
    const workspace = await getWorkspaceDetails(user.id, workspaceId);
    return NextResponse.json({ workspace });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { workspaceId } = await context.params;
    const body = await req.json();
    const workspace = await updateWorkspace(user.id, workspaceId, body);
    return NextResponse.json({ workspace });
  } catch (error) {
    return handleApiError(error);
  }
}
