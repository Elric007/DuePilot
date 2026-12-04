import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireSessionUser } from "@/lib/auth/session";
import { handleApiError, ValidationError } from "@/lib/errors/app-error";
import { assertWorkspaceMember } from "@/services/workspace.service";
import { WORKSPACE_COOKIE_NAME } from "@/lib/workspace-context";

const switchSchema = z.object({
  workspaceId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireSessionUser();
    const body = await req.json();
    const parsed = switchSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("workspaceId is required");
    }

    await assertWorkspaceMember(user.id, parsed.data.workspaceId);

    const response = NextResponse.json({ activeWorkspaceId: parsed.data.workspaceId });
    response.cookies.set(WORKSPACE_COOKIE_NAME, parsed.data.workspaceId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
