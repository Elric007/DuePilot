import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/lib/errors/app-error";
import { getWorkspaceDashboard } from "@/services/workspace.service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { workspaceId } = await context.params;
    const dashboard = await getWorkspaceDashboard(user.id, workspaceId);
    return NextResponse.json(dashboard);
  } catch (error) {
    return handleApiError(error);
  }
}
