"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { prisma } from "../db";
import { createSession, destroySession, verifyPassword } from "../auth";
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

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (!user || !user.isActive || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    await auditLog({ action: "LOGIN_FAILED", entity: "User", details: { email: parsed.data.email } });
    return { ok: false, error: "Invalid email or password" };
  }

  const h = await headers();
  await createSession(user.id, h.get("x-forwarded-for") ?? undefined, h.get("user-agent") ?? undefined);
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await auditLog({ userId: user.id, action: "LOGIN", entity: "User", entityId: user.id });
  redirect("/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
