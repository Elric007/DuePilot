import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/lib/errors/app-error";
import { updateUserProfile } from "@/services/auth.service";

export async function PATCH(req: NextRequest) {
  try {
    const sessionUser = await requireSessionUser();
    const body = await req.json();
    const user = await updateUserProfile(sessionUser.id, body);
    return NextResponse.json({ user });
  } catch (error) {
    return handleApiError(error);
  }
}
