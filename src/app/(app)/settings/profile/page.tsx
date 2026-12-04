import { getActiveWorkspaceContext } from "@/lib/workspace-context";
import { ProfileSettingsForm } from "@/components/settings/profile-settings-form";

export default async function UserProfilePage() {
  const { user } = await getActiveWorkspaceContext();

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#141A15]">
          User profile
        </h1>
        <p className="text-sm text-[#5C655E] mt-0.5">
          Manage your personal details and default timezone for deadline reminders.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E7E2] bg-white p-6">
        <ProfileSettingsForm
          initialName={user.name}
          email={user.email}
          initialTimezone={user.timezone}
        />
      </div>
    </div>
  );
}
