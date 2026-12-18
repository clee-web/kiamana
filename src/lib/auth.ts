import { redirect } from "next/navigation";
import { prisma } from "./db";
import { hasPermission, type Permission } from "./permissions";
import { createClient } from "./supabase/server";
import type { Role, User } from "@prisma/client";

export type SessionUser = Pick<User, "id" | "email" | "name" | "role" | "isActive">;

/**
 * Resolves the current staff member from the Supabase Auth session
 * (SSR cookies) and joins it to the application profile (roles/permissions).
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();
  if (!authUser?.email) return null;

  const profile = await prisma.user.findFirst({
    where: {
      OR: [{ authUserId: authUser.id }, { email: authUser.email.toLowerCase() }],
    },
  });
  if (!profile || !profile.isActive) return null;

  const { id, email, name, role } = profile;
  return { id, email, name, role, isActive: profile.isActive };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const user = await requireUser();
  if (!hasPermission(user.role as Role, permission)) redirect("/dashboard?denied=1");
  return user;
}

export function userCan(user: SessionUser | null, permission: Permission): boolean {
  return !!user && hasPermission(user.role as Role, permission);
}
