import { Resend } from "resend";
import { AppError } from "@/lib/errors/app-error";

export interface SendReminderEmailInput {
  to: string;
  recipientName: string;
  deadlineTitle: string;
  dueDateFormatted: string;
  daysBefore: number;
  workspaceName: string;
  idempotencyKey: string;
  dashboardUrl: string;
}

export interface EmailSendResult {
  providerMessageId: string;
}

export async function sendReminderEmail(
  input: SendReminderEmailInput
): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new AppError(
      "RESEND_API_KEY is not configured",
      503,
      "EMAIL_NOT_CONFIGURED"
    );
  }

  const resend = new Resend(apiKey);
  const from =
    process.env.RESEND_FROM_EMAIL || "DuePilot <reminders@duepilot.app>";

  const urgency =
    input.daysBefore === 0
      ? "Due today"
      : input.daysBefore === 1
      ? "Due tomorrow"
      : `Due in ${input.daysBefore} days`;

  const subject = `[DuePilot] ${urgency}: ${input.deadlineTitle}`;

  const html = `
    <div style="font-family: Inter, -apple-system, sans-serif; background-color: #F7F8F5; padding: 32px 16px; color: #141A15;">
      <div style="max-width: 520px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E5E7E2; border-radius: 12px; padding: 28px;">
        <div style="font-size: 14px; font-weight: 600; color: #1F4529; margin-bottom: 16px;">DuePilot</div>
        <h1 style="font-size: 18px; font-weight: 600; margin: 0 0 8px;">${input.deadlineTitle}</h1>
        <p style="font-size: 14px; color: #5C655E; margin: 0 0 20px;">
          Hi ${input.recipientName}, this is a scheduled reminder for your <strong>${input.workspaceName}</strong> workspace.
        </p>
        <div style="background: #F7F8F5; border: 1px solid #E5E7E2; border-radius: 8px; padding: 14px; margin-bottom: 20px;">
          <div style="font-size: 12px; color: #7C857E;">Due Date</div>
          <div style="font-size: 15px; font-weight: 600; color: #141A15; margin-top: 2px;">${input.dueDateFormatted} (${urgency})</div>
        </div>
        <a href="${input.dashboardUrl}" style="display: inline-block; background: #1F4529; color: #FFFFFF; text-decoration: none; font-size: 13px; font-weight: 500; padding: 10px 18px; border-radius: 8px;">
          View in DuePilot
        </a>
      </div>
    </div>
  `;

  const { data, error } = await resend.emails.send(
    {
      from,
      to: input.to,
      subject,
      html,
    },
    {
      idempotencyKey: input.idempotencyKey,
    }
  );

  if (error || !data?.id) {
    throw new AppError(
      `Resend delivery failed: ${error?.message ?? "Unknown error"}`,
      502,
      "EMAIL_DELIVERY_FAILED"
    );
  }

  return { providerMessageId: data.id };
}
