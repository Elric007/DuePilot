"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Activity,
  Briefcase,
  Building2,
  Calendar,
  CalendarCheck2,
  Check,
  ChevronDown,
  FileText,
  Home,
  LogOut,
  Menu,
  MoreHorizontal,
  Plus,
  Settings,
  User as UserIcon,
  X,
} from "lucide-react";
import { DuePilotLogo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface SidebarWorkspace {
  id: string;
  name: string;
  type: "PERSONAL" | "BUSINESS";
  role: string;
}

export interface SidebarUser {
  id: string;
  name: string;
  email: string;
}

interface AppSidebarProps {
  workspaces: SidebarWorkspace[];
  activeWorkspace: SidebarWorkspace;
  user: SidebarUser;
}

const NAV_ITEMS = [
  { label: "Overview", href: "/dashboard", icon: Home },
  { label: "Documents", href: "/documents", icon: FileText },
  { label: "Deadlines", href: "/deadlines", icon: CalendarCheck2 },
  { label: "Calendar", href: "/calendar", icon: Calendar },
  { label: "Activity", href: "/activity", icon: Activity },
];

export function AppSidebar({ workspaces, activeWorkspace, user }: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [wsMenuOpen, setWsMenuOpen] = React.useState(false);
  const [userMenuOpen, setUserMenuOpen] = React.useState(false);
  const [createModalOpen, setCreateModalOpen] = React.useState(false);

  // Create workspace modal state
  const [newWsName, setNewWsName] = React.useState("");
  const [newWsType, setNewWsType] = React.useState<"PERSONAL" | "BUSINESS">("BUSINESS");
  const [creating, setCreating] = React.useState(false);
  const [createError, setCreateError] = React.useState<string | null>(null);

  async function switchWorkspace(workspaceId: string) {
    await fetch("/api/v1/workspaces/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspaceId }),
    });
    setWsMenuOpen(false);
    router.refresh();
  }

  async function handleCreateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/v1/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newWsName, type: newWsType }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateError(data?.error?.message ?? "Failed to create workspace");
        setCreating(false);
        return;
      }
      await fetch("/api/v1/workspaces/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId: data.workspace.id }),
      });
      setCreateModalOpen(false);
      setNewWsName("");
      setCreating(false);
      router.refresh();
    } catch {
      setCreateError("Network error creating workspace");
      setCreating(false);
    }
  }

  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#F3F5F1] border-r border-[#E5E7E2] px-3 py-5">
      <div>
        <div className="px-2.5 mb-6 flex items-center justify-between">
          <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
            <DuePilotLogo />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden rounded-md p-1 text-[#5C655E] hover:bg-[#E4ECE6]"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                  isActive
                    ? "bg-[#E4ECE6] text-[#141A15] font-medium"
                    : "text-[#5C655E] hover:bg-[#EAEFEA] hover:text-[#141A15]"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive ? "text-[#1F4529]" : "text-[#5C655E]"
                  )}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Workspace Switcher + User Profile */}
      <div className="space-y-3 pt-4">
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setWsMenuOpen((v) => !v);
              setUserMenuOpen(false);
            }}
            className="flex w-full items-center justify-between rounded-lg border border-[#E5E7E2] bg-white px-3 py-2 text-xs font-medium text-[#141A15] hover:bg-[#F7F8F5] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              {activeWorkspace.type === "BUSINESS" ? (
                <Building2 className="h-3.5 w-3.5 text-[#5C655E] shrink-0" />
              ) : (
                <Briefcase className="h-3.5 w-3.5 text-[#5C655E] shrink-0" />
              )}
              <span className="truncate">{activeWorkspace.name}</span>
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-[#7C857E] shrink-0" />
          </button>

          {wsMenuOpen && (
            <div className="absolute bottom-full left-0 right-0 mb-1.5 rounded-xl border border-[#E5E7E2] bg-white p-1.5 shadow-md z-40">
              <div className="px-2 py-1 text-[11px] font-medium text-[#7C857E]">
                Switch workspace
              </div>
              <div className="max-h-48 overflow-y-auto space-y-0.5">
                {workspaces.map((ws) => (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => switchWorkspace(ws.id)}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-[#F3F5F1] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#141A15] truncate">{ws.name}</p>
                      <p className="text-[10px] text-[#7C857E] uppercase tracking-wider">
                        {ws.type}
                      </p>
                    </div>
                    {ws.id === activeWorkspace.id && (
                      <Check className="h-3.5 w-3.5 text-[#1F4529] shrink-0" />
                    )}
                  </button>
                ))}
              </div>
              <div className="mt-1 border-t border-[#E5E7E2] pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setWsMenuOpen(false);
                    setCreateModalOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#1F4529] hover:bg-[#E6F0E8]/60 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create workspace
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Footer */}
        <div className="relative">
          <div className="flex items-center justify-between rounded-lg px-2 py-1.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1F4529] text-xs font-medium text-white">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[#141A15]">{user.name}</p>
                <p className="truncate text-[11px] text-[#7C857E]">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setUserMenuOpen((v) => !v);
                setWsMenuOpen(false);
              }}
              className="rounded-md p-1 text-[#7C857E] hover:bg-[#E4ECE6] hover:text-[#141A15] cursor-pointer"
              aria-label="User menu"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>

          {userMenuOpen && (
            <div className="absolute bottom-full left-0 right-0 mb-1.5 rounded-xl border border-[#E5E7E2] bg-white p-1.5 shadow-md z-40">
              <Link
                href="/settings/workspace"
                onClick={() => setUserMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-[#141A15] hover:bg-[#F3F5F1]"
              >
                <Settings className="h-3.5 w-3.5 text-[#5C655E]" />
                Workspace settings
              </Link>
              <Link
                href="/settings/profile"
                onClick={() => setUserMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-[#141A15] hover:bg-[#F3F5F1]"
              >
                <UserIcon className="h-3.5 w-3.5 text-[#5C655E]" />
                User profile
              </Link>
              <div className="my-1 border-t border-[#E5E7E2]" />
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="lg:hidden flex items-center justify-between border-b border-[#E5E7E2] bg-[#F3F5F1] px-4 py-3">
        <DuePilotLogo />
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="rounded-lg border border-[#E5E7E2] bg-white p-2 text-[#141A15]"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" />
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/25"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Create Workspace Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#E5E7E2] bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-[#141A15]">
                Create new workspace
              </h2>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="rounded-md p-1 text-[#7C857E] hover:bg-[#F3F5F1]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateWorkspace} className="space-y-4">
              {createError && (
                <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                  {createError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setNewWsType("PERSONAL")}
                  className={cn(
                    "rounded-lg border p-3 text-left text-xs transition-colors cursor-pointer",
                    newWsType === "PERSONAL"
                      ? "border-[#1F4529] bg-[#E6F0E8]/60 font-medium"
                      : "border-[#E5E7E2] hover:bg-[#F7F8F5]"
                  )}
                >
                  <Briefcase className="h-4 w-4 text-[#1F4529] mb-1.5" />
                  Personal
                </button>
                <button
                  type="button"
                  onClick={() => setNewWsType("BUSINESS")}
                  className={cn(
                    "rounded-lg border p-3 text-left text-xs transition-colors cursor-pointer",
                    newWsType === "BUSINESS"
                      ? "border-[#1F4529] bg-[#E6F0E8]/60 font-medium"
                      : "border-[#E5E7E2] hover:bg-[#F7F8F5]"
                  )}
                >
                  <Building2 className="h-4 w-4 text-[#1F4529] mb-1.5" />
                  Business
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#141A15]">
                  Workspace name
                </label>
                <Input
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder={newWsType === "BUSINESS" ? "Acme Operations" : "Household"}
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setCreateModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={creating}>
                  {creating ? "Creating..." : "Create workspace"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
