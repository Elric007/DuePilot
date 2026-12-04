import { getActiveWorkspaceContext } from "@/lib/workspace-context";
import { getWorkspaceDetails } from "@/services/workspace.service";
import { WorkspaceSettingsForm } from "@/components/settings/workspace-settings-form";
import { StatusPill } from "@/components/ui/status-pill";

export default async function WorkspaceSettingsPage() {
  const { user, activeWorkspace } = await getActiveWorkspaceContext();
  const details = await getWorkspaceDetails(user.id, activeWorkspace.id);
  const canEdit = details.currentUserRole === "OWNER" || details.currentUserRole === "ADMIN";

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#141A15]">
          Workspace settings
        </h1>
        <p className="text-sm text-[#5C655E] mt-0.5">
          Manage your active workspace configuration and members.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E7E2] bg-white p-6">
        <WorkspaceSettingsForm
          workspaceId={details.id}
          initialName={details.name}
          type={details.type}
          canEdit={canEdit}
        />
      </div>

      <div className="rounded-xl border border-[#E5E7E2] bg-white p-6">
        <h2 className="text-sm font-semibold text-[#141A15] mb-3">Members</h2>
        <div className="divide-y divide-[#E5E7E2]">
          {details.members.map((member) => (
            <div key={member.id} className="flex items-center justify-between py-3">
              <div>
                <p className="text-sm font-medium text-[#141A15]">{member.user.name}</p>
                <p className="text-xs text-[#7C857E]">{member.user.email}</p>
              </div>
              <StatusPill tone={member.role === "OWNER" ? "sage" : "neutral"}>
                {member.role}
              </StatusPill>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
