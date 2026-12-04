import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/lib/errors/app-error";
import { createWorkspace, listUserWorkspaces } from "@/services/workspace.service";

export async function GET() {
  try {
    const user = await requireSessionUser();
    const workspaces = await listUserWorkspaces(user.id);
    return NextResponse.json({ workspaces });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireSessionUser();
    const body = await req.json();
    const workspace = await createWorkspace(user.id, body);
    return NextResponse.json({ workspace }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
