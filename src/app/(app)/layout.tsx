import * as React from "react";
import { getActiveWorkspaceContext } from "@/lib/workspace-context";
import { AppSidebar } from "@/components/layout/app-sidebar";

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, workspaces, activeWorkspace } = await getActiveWorkspaceContext();

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F7F8F5]">
      <AppSidebar
        workspaces={workspaces.map((w) => ({
          id: w.id,
          name: w.name,
          type: w.type,
          role: w.role,
        }))}
        activeWorkspace={{
          id: activeWorkspace.id,
          name: activeWorkspace.name,
          type: activeWorkspace.type,
          role: activeWorkspace.role,
        }}
        user={{
          id: user.id,
          name: user.name,
          email: user.email,
        }}
      />
      <main className="flex-1 min-w-0 px-4 py-6 sm:px-8 sm:py-7">
        <div className="mx-auto max-w-[1200px]">{children}</div>
      </main>
    </div>
  );
}
