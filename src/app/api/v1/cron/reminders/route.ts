import { NextRequest, NextResponse } from "next/server";
import { handleApiError, UnauthorizedError } from "@/lib/errors/app-error";
import { processDueReminders } from "@/services/reminder.service";

export async function POST(req: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = req.headers.get("authorization");
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      throw new UnauthorizedError("Invalid cron authorization");
    }

    const summary = await processDueReminders();
    return NextResponse.json({ summary });
  } catch (error) {
    return handleApiError(error);
  }
}
