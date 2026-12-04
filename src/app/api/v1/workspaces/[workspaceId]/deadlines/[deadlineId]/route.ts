import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/lib/errors/app-error";
import { deleteDeadline, updateDeadline } from "@/services/deadline.service";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string; deadlineId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { workspaceId, deadlineId } = await context.params;
    const body = await req.json();
    const deadline = await updateDeadline(user.id, workspaceId, deadlineId, body);
    return NextResponse.json({ deadline });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ workspaceId: string; deadlineId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { workspaceId, deadlineId } = await context.params;
    const result = await deleteDeadline(user.id, workspaceId, deadlineId);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
