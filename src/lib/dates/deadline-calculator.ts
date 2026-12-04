import { DeadlineType } from "@prisma/client";
import { ValidationError } from "@/lib/errors/app-error";

export interface CalculatedDeadlineDraft {
  title: string;
  type: DeadlineType;
  dueDate: Date;
  noticePeriodDays?: number;
  description?: string;
}

/**
 * Parses an ISO YYYY-MM-DD date string deterministically into a UTC Date at 09:00:00Z
 * (safe midday/morning anchor that avoids DST midnight boundary drift).
 */
export function parseIsoDateStrict(isoDate: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    throw new ValidationError(`Invalid ISO date format: ${isoDate}`);
  }
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 9, 0, 0, 0));

  // Verify no calendar rollover (e.g. 2026-02-31 rolling into March)
  if (
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== m - 1 ||
    date.getUTCDate() !== d
  ) {
    throw new ValidationError(`Non-existent calendar date: ${isoDate}`);
  }

  return date;
}

/**
 * Deterministically subtracts N calendar days from a Date in UTC.
 */
export function subtractCalendarDays(baseDate: Date, days: number): Date {
  if (!Number.isInteger(days) || days < 0 || days > 3650) {
    throw new ValidationError(`Invalid day offset: ${days}`);
  }
  const result = new Date(baseDate.getTime());
  result.setUTCDate(result.getUTCDate() - days);
  return result;
}

/**
 * Deterministically computes reminder scheduledFor timestamps from a dueDate and offsets.
 */
export function calculateReminderSchedules(
  dueDate: Date,
  daysBeforeList: number[]
): { daysBefore: number; scheduledFor: Date }[] {
  const uniqueDays = Array.from(
    new Set(daysBeforeList.filter((d) => Number.isInteger(d) && d >= 0 && d <= 3650))
  ).sort((a, b) => b - a);

  return uniqueDays.map((daysBefore) => ({
    daysBefore,
    scheduledFor: subtractCalendarDays(dueDate, daysBefore),
  }));
}

/**
 * Deterministically derives actionable deadlines from human-verified extraction fields.
 * AI never computes these dates; backend logic owns all calculations.
 */
export function deriveDeadlinesFromVerifiedFields(input: {
  documentTitle: string;
  expiryDate?: string | null;
  renewalDate?: string | null;
  noticePeriodDays?: number | null;
  autoRenewalEnabled?: boolean;
}): CalculatedDeadlineDraft[] {
  const drafts: CalculatedDeadlineDraft[] = [];

  if (input.expiryDate) {
    const expiry = parseIsoDateStrict(input.expiryDate);
    drafts.push({
      title: `${input.documentTitle} — Expiry`,
      type: DeadlineType.EXPIRATION,
      dueDate: expiry,
    });
  }

  if (input.renewalDate) {
    const renewal = parseIsoDateStrict(input.renewalDate);
    drafts.push({
      title: `${input.documentTitle} — Renewal`,
      type: DeadlineType.RENEWAL,
      dueDate: renewal,
      description: input.autoRenewalEnabled ? "Auto-renewal enabled" : undefined,
    });
  }

  if (input.noticePeriodDays && input.noticePeriodDays > 0) {
    const anchorStr = input.renewalDate || input.expiryDate;
    if (anchorStr) {
      const anchor = parseIsoDateStrict(anchorStr);
      const noticeDate = subtractCalendarDays(anchor, input.noticePeriodDays);
      drafts.push({
        title: `${input.documentTitle} — Cancellation notice`,
        type: DeadlineType.CANCELLATION_NOTICE,
        dueDate: noticeDate,
        noticePeriodDays: input.noticePeriodDays,
        description: `${input.noticePeriodDays}-day notice required before ${anchorStr}`,
      });
    }
  }

  return drafts;
}
