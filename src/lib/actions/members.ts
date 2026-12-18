"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "../db";
import { getCurrentUser, requirePermission } from "../auth";
import { auditLog } from "../audit";
import { getSettings } from "../settings";
import { memberInputSchema, memberUpdateSchema, type MemberInput } from "../validation";
import type { ActionResult } from "./auth";

export type MemberResult = ActionResult & { memberId?: string };

function normalizePhone(phone: string) {
  let p = phone.replace(/[\s-]/g, "");
  if (p.startsWith("+254")) p = "0" + p.slice(4);
  if (p.startsWith("254")) p = "0" + p.slice(3);
  return p;
}

async function findDuplicate(phone: string, idNumber?: string | null, excludeId?: string) {
  const normalized = normalizePhone(phone);
  const or: object[] = [{ phone: normalized }, { phone }];
  if (idNumber) or.push({ idNumber });
  const dup = await prisma.member.findFirst({
    where: {
      deletedAt: null,
      OR: or,
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    },
    select: { id: true, fullName: true, phone: true },
  });
  return dup;
}

export async function createMember(
  input: MemberInput,
  source: "PUBLIC" | "ADMIN" = "PUBLIC",
  referrerId?: string | null
): Promise<MemberResult> {
  const parsed = memberInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const data = parsed.data;

  if (source === "PUBLIC") {
    const settings = await getSettings();
    if (!settings.publicRegistrationEnabled) {
      return { ok: false, error: "Online registration is currently closed." };
    }
    if (settings.idNumberRequired && !data.idNumber) {
      return { ok: false, error: "National ID number is required." };
    }
  } else {
    const user = await requirePermission("members.create");
    void user;
  }

  const phone = normalizePhone(data.phone);
  const dup = await findDuplicate(phone, data.idNumber || null);
  if (dup) {
    return { ok: false, error: `A member with this phone number or ID already exists (${dup.fullName}).` };
  }

  // Resolve attribution: admin-entered records use the acting user; public
  // registrations may arrive via a staff referral link (?ref=<userId>).
  let attributedById: string | null = null;
  if (source === "ADMIN") {
    attributedById = (await getCurrentUser())?.id ?? null;
  } else if (referrerId) {
    const referrer = await prisma.user.findFirst({
      where: { id: referrerId, isActive: true },
      select: { id: true },
    });
    attributedById = referrer?.id ?? null;
  }

  const member = await prisma.member.create({
    data: {
      fullName: data.fullName,
      phone,
      idNumber: data.idNumber || null,
      county: data.county,
      constituency: data.constituency,
      ward: data.ward,
      pollingStation: data.pollingStation || null,
      status: data.status,
      recordStatus: "COMPLETE",
      consentGiven: true,
      consentAt: new Date(),
      consentText: (await getSettings()).consentText,
      source: source === "ADMIN" ? "ADMIN" : referrerId ? "REFERRAL" : "SELF",
      registeredById: attributedById,
    },
  });

  await auditLog({
    userId: attributedById,
    action: source === "PUBLIC" ? (referrerId ? "MEMBER_REFERRAL_REGISTER" : "MEMBER_SELF_REGISTER") : "MEMBER_CREATE",
    entity: "Member",
    entityId: member.id,
    details: { phone, county: data.county, referrerId: attributedById },
  });

  revalidatePath("/members");
  revalidatePath("/dashboard");
  revalidatePath("/follow-ups");
  return { ok: true, memberId: member.id };
}

export async function updateMember(memberId: string, input: unknown): Promise<ActionResult> {
  await requirePermission("members.edit");
  const parsed = memberUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const existing = await prisma.member.findFirst({ where: { id: memberId, deletedAt: null } });
  if (!existing) return { ok: false, error: "Member not found" };

  const data = parsed.data;
  const phone = data.phone ? normalizePhone(data.phone) : existing.phone;
  const idNumber = data.idNumber === undefined ? existing.idNumber : data.idNumber || null;

  const dup = await findDuplicate(phone, idNumber, memberId);
  if (dup) {
    return { ok: false, error: `Duplicate record exists for ${dup.fullName} (${dup.phone}).` };
  }

  await prisma.member.update({
    where: { id: memberId },
    data: {
      ...(data.fullName !== undefined && { fullName: data.fullName }),
      phone,
      idNumber,
      ...(data.county !== undefined && { county: data.county }),
      ...(data.constituency !== undefined && { constituency: data.constituency }),
      ...(data.ward !== undefined && { ward: data.ward }),
      ...(data.pollingStation !== undefined && { pollingStation: data.pollingStation || null }),
      ...(data.status !== undefined && { status: data.status }),
      ...(data.recordStatus !== undefined && { recordStatus: data.recordStatus }),
    },
  });

  const user = await getCurrentUser();
  await auditLog({
    userId: user?.id,
    action: "MEMBER_UPDATE",
    entity: "Member",
    entityId: memberId,
    details: data,
  });
  revalidatePath(`/members/${memberId}`);
  revalidatePath("/members");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function setMemberRecordStatus(memberId: string, recordStatus: string): Promise<ActionResult> {
  await requirePermission("members.edit");
  const allowed = ["COMPLETE", "INCOMPLETE", "PENDING_VERIFICATION", "CORRECTION_REQUESTED", "DELETION_REQUESTED"];
  if (!allowed.includes(recordStatus)) return { ok: false, error: "Invalid status" };

  const member = await prisma.member.findFirst({ where: { id: memberId, deletedAt: null } });
  if (!member) return { ok: false, error: "Member not found" };

  await prisma.member.update({
    where: { id: memberId },
    data: { recordStatus: recordStatus as never },
  });

  // Auto-create a follow-up for actionable statuses
  const followUpType =
    recordStatus === "INCOMPLETE" ? "INCOMPLETE_RECORD"
    : recordStatus === "CORRECTION_REQUESTED" ? "CORRECTION"
    : recordStatus === "DELETION_REQUESTED" ? "DELETION"
    : recordStatus === "PENDING_VERIFICATION" ? "VERIFICATION"
    : null;
  if (followUpType) {
    const open = await prisma.followUp.findFirst({
      where: { memberId, type: followUpType, status: { in: ["OPEN", "IN_PROGRESS"] } },
    });
    if (!open) {
      await prisma.followUp.create({ data: { memberId, type: followUpType as never } });
    }
  }

  const user = await getCurrentUser();
  await auditLog({
    userId: user?.id,
    action: "MEMBER_STATUS_CHANGE",
    entity: "Member",
    entityId: memberId,
    details: { from: member.recordStatus, to: recordStatus },
  });
  revalidatePath(`/members/${memberId}`);
  revalidatePath("/members");
  revalidatePath("/follow-ups");
  return { ok: true };
}

export async function softDeleteMember(memberId: string): Promise<ActionResult> {
  await requirePermission("members.delete");
  const member = await prisma.member.findFirst({ where: { id: memberId, deletedAt: null } });
  if (!member) return { ok: false, error: "Member not found" };

  const settings = await getSettings();
  await prisma.member.update({
    where: { id: memberId },
    data: { deletedAt: new Date(), status: "INACTIVE" },
  });
  // Anonymize sensitive fields; retain non-identifying record per retention policy
  await prisma.member.update({
    where: { id: memberId },
    data: {
      fullName: "[Deleted]",
      phone: `deleted-${memberId.slice(-8)}`,
      idNumber: null,
      recordStatus: "DELETION_REQUESTED",
    },
  });
  void settings;

  const user = await getCurrentUser();
  await auditLog({
    userId: user?.id,
    action: "MEMBER_DELETE",
    entity: "Member",
    entityId: memberId,
    details: { retentionDays: settings.dataRetentionDays },
  });
  revalidatePath("/members");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function restoreMember(memberId: string): Promise<ActionResult> {
  await requirePermission("members.delete");
  const member = await prisma.member.findFirst({ where: { id: memberId, deletedAt: { not: null } } });
  if (!member) return { ok: false, error: "Deleted member not found" };
  await prisma.member.update({
    where: { id: memberId },
    data: { deletedAt: null, status: "ACTIVE", recordStatus: "COMPLETE" },
  });
  const user = await getCurrentUser();
  await auditLog({ userId: user?.id, action: "MEMBER_RESTORE", entity: "Member", entityId: memberId });
  revalidatePath("/members");
  return { ok: true };
}
