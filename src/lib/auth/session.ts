import { auth } from "./auth";
import { UnauthorizedError } from "@/lib/errors/app-error";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  timezone: string;
}

export async function getSessionUser(): Promise<AuthenticatedUser | null> {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) {
    return null;
  }
  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name ?? "User",
    timezone: session.user.timezone ?? "UTC",
  };
}

export async function requireSessionUser(): Promise<AuthenticatedUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new UnauthorizedError("Authentication required");
  }
  return user;
}
