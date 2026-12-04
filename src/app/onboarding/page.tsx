import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { listUserWorkspaces } from "@/services/workspace.service";
import { DuePilotLogo } from "@/components/ui/logo";
import { OnboardingForm } from "@/components/auth/onboarding-form";

export default async function OnboardingPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const workspaces = await listUserWorkspaces(user.id);
  if (workspaces.length > 0) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#F7F8F5] px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <DuePilotLogo className="mb-4" />
          <h1 className="text-xl font-semibold tracking-tight text-[#141A15]">
            Set up your first workspace
          </h1>
          <p className="mt-1 text-sm text-[#5C655E]">
            You can create additional Personal or Business workspaces anytime.
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7E2] bg-white p-6 shadow-xs">
          <OnboardingForm userName={user.name} />
        </div>
      </div>
    </div>
  );
}
