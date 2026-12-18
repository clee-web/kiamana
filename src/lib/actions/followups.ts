"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "../db";
import { getCurrentUser, requirePermission } from "../auth";
import { auditLog } from "../audit";
import { followUpSchema } from "../validation";
import type { ActionResult } from "./auth";

export async function createFollowUp(input: unknown): Promise<ActionResult> {
  await requirePermission("followups.manage");
  const parsed = followUpSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input" };
  const d = parsed.data;

  const member = await prisma.member.findFirst({ where: { id: d.memberId, deletedAt: null } });
  if (!member) return { ok: false, error: "Member not found" };

  const followUp = await prisma.followUp.create({
    data: {
      memberId: d.memberId,
      type: d.type,
      notes: d.notes || null,
      assignedToId: d.assignedToId || null,
      status: d.assignedToId ? "IN_PROGRESS" : "OPEN",
    },
  });

  const user = await getCurrentUser();
  await auditLog({
    userId: user?.id,
    action: "FOLLOWUP_CREATE",
    entity: "FollowUp",
    entityId: followUp.id,
    details: { memberId: d.memberId, type: d.type },
  });
  revalidatePath("/follow-ups");
  return { ok: true };
}

export async function updateFollowUp(
  id: string,
  patch: { status?: string; assignedToId?: string | null; notes?: string }
): Promise<ActionResult> {
  await requirePermission("followups.manage");
  const allowed = ["OPEN", "IN_PROGRESS", "RESOLVED"];
  if (patch.status && !allowed.includes(patch.status)) return { ok: false, error: "Invalid status" };

  const existing = await prisma.followUp.findUnique({ where: { id } });
  if (!existing) return { ok: false, error: "Follow-up not found" };

  await prisma.followUp.update({
    where: { id },
    data: {
      ...(patch.status && {
        status: patch.status as never,
        resolvedAt: patch.status === "RESOLVED" ? new Date() : null,
      }),
      ...(patch.assignedToId !== undefined && { assignedToId: patch.assignedToId || null }),
      ...(patch.notes !== undefined && { notes: patch.notes || null }),
      ...(patch.status === "IN_PROGRESS" && !existing.assignedToId ? {} : {}),
    },
  });

  const user = await getCurrentUser();
  await auditLog({
    userId: user?.id,
    action: "FOLLOWUP_UPDATE",
    entity: "FollowUp",
    entityId: id,
    details: patch,
  });
  revalidatePath("/follow-ups");
  return { ok: true };
}
