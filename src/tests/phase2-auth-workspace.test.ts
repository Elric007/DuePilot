import { describe, it, expect, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import { WorkspaceRole, WorkspaceType } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { registerUser } from "@/services/auth.service";
import {
  assertWorkspaceMember,
  createWorkspace,
  getWorkspaceDashboard,
  listUserWorkspaces,
  updateWorkspace,
} from "@/services/workspace.service";
import { ConflictError, ForbiddenError, ValidationError } from "@/lib/errors/app-error";

const createdUserIds: string[] = [];
const createdWorkspaceIds: string[] = [];

afterAll(async () => {
  if (createdWorkspaceIds.length > 0) {
    await prisma.workspace.deleteMany({
      where: { id: { in: createdWorkspaceIds } },
    });
  }
  if (createdUserIds.length > 0) {
    await prisma.user.deleteMany({
      where: { id: { in: createdUserIds } },
    });
  }
  await prisma.$disconnect();
});

describe("Phase 2: Authentication & Workspace Isolation", () => {
  it("registers a new user with hashed password and rejects duplicate emails", async () => {
    const email = `phase2-${Date.now()}@duepilot.test`;
    const user = await registerUser({
      name: "Alex Carter",
      email,
      password: "StrongPassword123!",
      timezone: "America/Los_Angeles",
    });
    createdUserIds.push(user.id);

    expect(user.email).toBe(email.toLowerCase());
    expect(user.timezone).toBe("America/Los_Angeles");

    const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
    expect(dbUser).not.toBeNull();
    expect(dbUser!.passwordHash).not.toBe("StrongPassword123!");
    expect(await bcrypt.compare("StrongPassword123!", dbUser!.passwordHash)).toBe(true);

    await expect(
      registerUser({
        name: "Duplicate User",
        email,
        password: "StrongPassword123!",
        timezone: "UTC",
      })
    ).rejects.toThrow(ConflictError);
  });

  it("rejects weak passwords or invalid emails during registration", async () => {
    await expect(
      registerUser({
        name: "Bad",
        email: "not-an-email",
        password: "short",
        timezone: "UTC",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("creates Personal and Business workspaces and enforces strict tenant isolation", async () => {
    const owner = await registerUser({
      name: "Owner User",
      email: `owner-${Date.now()}@duepilot.test`,
      password: "Password1234!",
      timezone: "UTC",
    });
    const outsider = await registerUser({
      name: "Outsider User",
      email: `outsider-${Date.now()}@duepilot.test`,
      password: "Password1234!",
      timezone: "UTC",
    });
    createdUserIds.push(owner.id, outsider.id);

    const personalWs = await createWorkspace(owner.id, {
      name: "Personal Life",
      type: WorkspaceType.PERSONAL,
    });
    const businessWs = await createWorkspace(owner.id, {
      name: "Acme Studio",
      type: WorkspaceType.BUSINESS,
    });
    createdWorkspaceIds.push(personalWs.id, businessWs.id);

    const ownerWorkspaces = await listUserWorkspaces(owner.id);
    expect(ownerWorkspaces).toHaveLength(2);
    expect(ownerWorkspaces.map((w) => w.type)).toEqual(["PERSONAL", "BUSINESS"]);

    const outsiderWorkspaces = await listUserWorkspaces(outsider.id);
    expect(outsiderWorkspaces).toHaveLength(0);

    // IDOR check: outsider must be blocked from reading or modifying owner's workspace
    await expect(
      assertWorkspaceMember(outsider.id, businessWs.id, WorkspaceRole.VIEWER)
    ).rejects.toThrow(ForbiddenError);

    await expect(
      getWorkspaceDashboard(outsider.id, businessWs.id)
    ).rejects.toThrow(ForbiddenError);

    await expect(
      updateWorkspace(outsider.id, businessWs.id, { name: "Hijacked" })
    ).rejects.toThrow(ForbiddenError);

    // Owner can read dashboard
    const dashboard = await getWorkspaceDashboard(owner.id, businessWs.id);
    expect(dashboard.workspace.id).toBe(businessWs.id);
    expect(dashboard.kpis.activeDocuments).toBe(0);
  });
});
