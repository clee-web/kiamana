"use server";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "../supabase/server";
import { requireUser } from "../auth";
import { auditLog } from "../audit";
import type { ActionResult } from "./auth";

export async function changePasswordAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const user = await requireUser();
  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  if (!current || !next) return { ok: false, error: "All fields are required" };
  if (next.length < 8) return { ok: false, error: "New password must be at least 8 characters" };
  if (next !== confirm) return { ok: false, error: "New passwords do not match" };
  if (next === current) return { ok: false, error: "New password must differ from the current one" };

  // Verify the current password with a non-persisted client so we don't
  // disturb the active SSR session cookies.
  const verifier = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
  const { error: verifyError } = await verifier.auth.signInWithPassword({
    email: user.email,
    password: current,
  });
  if (verifyError) return { ok: false, error: "Current password is incorrect" };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) return { ok: false, error: error.message };

  await auditLog({
    userId: user.id,
    action: "PASSWORD_CHANGE",
    entity: "User",
    entityId: user.id,
  });
  return { ok: true };
}
