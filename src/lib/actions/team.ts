"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "../db";
import { getCurrentUser, requirePermission } from "../auth";
import { auditLog } from "../audit";
import { createAdminClient } from "../supabase/admin";
import { userInputSchema } from "../validation";
import type { ActionResult } from "./auth";

export async function createUser(input: unknown): Promise<ActionResult> {
  await requirePermission("team.manage");
  const parsed = userInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const d = parsed.data;

  const email = d.email.toLowerCase();
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return { ok: false, error: "A user with this email already exists" };

  // Create the Supabase Auth account first
  const admin = createAdminClient();
  const { data: authData, error: authError } = await admin.auth.admin.createUser({
    email,
    password: d.password,
    email_confirm: true,
    user_metadata: { name: d.name },
  });
  if (authError || !authData.user) {
    return { ok: false, error: authError?.message ?? "Could not create auth account" };
  }

  const user = await prisma.user.create({
    data: {
      authUserId: authData.user.id,
      name: d.name,
      email,
      passwordHash: null,
      role: d.role,
    },
  });

  const actor = await getCurrentUser();
  await auditLog({
    userId: actor?.id,
    action: "USER_CREATE",
    entity: "User",
    entityId: user.id,
    details: { email, role: d.role },
  });
  revalidatePath("/team");
  return { ok: true };
}

export async function updateUser(
  id: string,
  patch: { name?: string; role?: string; isActive?: boolean; password?: string }
): Promise<ActionResult> {
  await requirePermission("team.manage");
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) return { ok: false, error: "User not found" };

  const actor = await getCurrentUser();
  if (actor?.id === id && patch.isActive === false) {
    return { ok: false, error: "You cannot deactivate your own account" };
  }
  const validRoles = ["SUPER_ADMIN", "ADMIN", "TEAM_MANAGER", "REGISTRATION_OFFICER"];
  if (patch.role && !validRoles.includes(patch.role)) return { ok: false, error: "Invalid role" };
  if (patch.password && patch.password.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters" };
  }

  await prisma.user.update({
    where: { id },
    data: {
      ...(patch.name && { name: patch.name }),
      ...(patch.role && { role: patch.role as never }),
      ...(patch.isActive !== undefined && { isActive: patch.isActive }),
    },
  });

  // Sync password / ban state to Supabase Auth when we have a linked account
  if (existing.authUserId && (patch.password || patch.isActive !== undefined)) {
    const admin = createAdminClient();
    if (patch.password) {
      await admin.auth.admin.updateUserById(existing.authUserId, { password: patch.password });
    }
    if (patch.isActive === false) {
      await admin.auth.admin.updateUserById(existing.authUserId, { ban_duration: "876000h" });
    } else if (patch.isActive === true) {
      await admin.auth.admin.updateUserById(existing.authUserId, { ban_duration: "none" });
    }
  }

  await prisma.session.deleteMany({ where: { userId: id } });

  await auditLog({
    userId: actor?.id,
    action: "USER_UPDATE",
    entity: "User",
    entityId: id,
    details: { ...patch, password: patch.password ? "[redacted]" : undefined },
  });
  revalidatePath("/team");
  return { ok: true };
}
