import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireSessionUser } from "@/lib/auth/session";
import { listUserWorkspaces } from "@/services/workspace.service";

export const WORKSPACE_COOKIE_NAME = "duepilot_workspace_id";

export async function getActiveWorkspaceContext() {
  const user = await requireSessionUser();
  const workspaces = await listUserWorkspaces(user.id);

  if (workspaces.length === 0) {
    redirect("/onboarding");
  }

  const cookieStore = await cookies();
  const requestedId = cookieStore.get(WORKSPACE_COOKIE_NAME)?.value;

  const activeWorkspace =
    workspaces.find((w) => w.id === requestedId) ?? workspaces[0];

  return {
    user,
    workspaces,
    activeWorkspace,
  };
}
