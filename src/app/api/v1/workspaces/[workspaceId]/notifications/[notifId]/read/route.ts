import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/lib/errors/app-error";
import { markNotificationRead } from "@/services/reminder.service";

export async function PATCH(
  _req: NextRequest,
  context: { params: Promise<{ workspaceId: string; notifId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { workspaceId, notifId } = await context.params;
    const notification = await markNotificationRead(user.id, workspaceId, notifId);
    return NextResponse.json({ notification });
  } catch (error) {
    return handleApiError(error);
  }
}
