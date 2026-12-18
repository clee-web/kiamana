"use server";

import { revalidatePath } from "next/cache";
import { requirePermission, getCurrentUser } from "../auth";
import { auditLog } from "../audit";
import { setSetting } from "../settings";
import { settingsSchema } from "../validation";
import type { ActionResult } from "./auth";

export async function saveSettings(input: unknown): Promise<ActionResult> {
  await requirePermission("settings.manage");
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid settings" };
  }
  const d = parsed.data;

  await Promise.all([
    setSetting("orgName", d.orgName),
    setSetting("orgMotto", d.orgMotto ?? ""),
    setSetting("logoUrl", d.logoUrl ?? ""),
    setSetting("registrationTarget", d.registrationTarget),
    setSetting("idNumberRequired", d.idNumberRequired),
    setSetting("consentText", d.consentText),
    setSetting("dataRetentionDays", d.dataRetentionDays),
    setSetting("publicRegistrationEnabled", d.publicRegistrationEnabled),
  ]);

  const user = await getCurrentUser();
  await auditLog({ userId: user?.id, action: "SETTINGS_UPDATE", entity: "Setting" });
  revalidatePath("/settings");
  return { ok: true };
}
