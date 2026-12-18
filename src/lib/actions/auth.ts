"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { prisma } from "../db";
import { createClient } from "../supabase/server";
import { auditLog } from "../audit";
import { loginSchema } from "../validation";

export type ActionResult = { ok: boolean; error?: string };

export async function loginAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const email = parsed.data.email.toLowerCase();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    const h = await headers();
    await auditLog({
      action: "LOGIN_FAILED",
      entity: "User",
      details: { email, reason: error?.message ?? "invalid credentials" },
      ip: h.get("x-forwarded-for") ?? null,
    });
    return { ok: false, error: "Invalid email or password" };
  }

  const profile = await prisma.user.findFirst({
    where: { OR: [{ authUserId: data.user.id }, { email }] },
  });
  if (!profile || !profile.isActive) {
    await supabase.auth.signOut();
    return { ok: false, error: "This account has been deactivated. Contact an administrator." };
  }

  const h = await headers();
  await prisma.user.update({ where: { id: profile.id }, data: { lastLoginAt: new Date() } });
  await auditLog({
    userId: profile.id,
    action: "LOGIN",
    entity: "User",
    entityId: profile.id,
    ip: h.get("x-forwarded-for") ?? null,
  });
  redirect("/dashboard");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
