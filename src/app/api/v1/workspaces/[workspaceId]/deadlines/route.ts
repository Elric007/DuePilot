import { NextRequest, NextResponse } from "next/server";
import { DeadlineStatus, DeadlineType } from "@prisma/client";
import { requireSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/lib/errors/app-error";
import { createDeadline, listDeadlines } from "@/services/deadline.service";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { workspaceId } = await context.params;
    const sp = req.nextUrl.searchParams;

    const statusParam = sp.get("status");
    const typeParam = sp.get("type");
    const q = sp.get("q") ?? undefined;
    const fromParam = sp.get("from");
    const toParam = sp.get("to");

    const status =
      statusParam && statusParam in DeadlineStatus
        ? (statusParam as DeadlineStatus)
        : undefined;
    const type =
      typeParam && typeParam in DeadlineType
        ? (typeParam as DeadlineType)
        : undefined;

    const deadlines = await listDeadlines(user.id, workspaceId, {
      status,
      type,
      q,
      from: fromParam ? new Date(fromParam) : undefined,
      to: toParam ? new Date(toParam) : undefined,
    });

    return NextResponse.json({ deadlines });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { workspaceId } = await context.params;
    const body = await req.json();
    const deadline = await createDeadline(user.id, workspaceId, body);
    return NextResponse.json({ deadline }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
