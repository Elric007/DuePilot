import { schedules } from "@trigger.dev/sdk/v3";
import { processDueReminders } from "@/services/reminder.service";

export const dispatchRemindersTask = schedules.task({
  id: "dispatch-due-reminders",
  cron: "*/15 * * * *",
  run: async () => {
    const summary = await processDueReminders();
    return summary;
  },
});
