import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/lib/errors/app-error";
import { listWorkspaceNotifications } from "@/services/reminder.service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { workspaceId } = await context.params;
    const notifications = await listWorkspaceNotifications(user.id, workspaceId);
    return NextResponse.json({ notifications });
  } catch (error) {
    return handleApiError(error);
  }
}
