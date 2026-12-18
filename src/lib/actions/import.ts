"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "../db";
import { getCurrentUser, requirePermission } from "../auth";
import { auditLog } from "../audit";
import { memberInputSchema, type MemberInput } from "../validation";
import { POLLING_STATIONS, WARD_CONSTITUENCY, WARD_COUNTY, WARD_NAME } from "../geo";
import { normalizePhone } from "./import-utils";
import type { ActionResult } from "./auth";

export type ImportRowResult = {
  row: number;
  name: string;
  status: "created" | "duplicate" | "error";
  message?: string;
};

export type ImportResult = ActionResult & { results?: ImportRowResult[] };

export async function importMembers(rows: unknown[]): Promise<ImportResult> {
  await requirePermission("import.manage");
  const user = await getCurrentUser();
  const results: ImportRowResult[] = [];
  let created = 0;

  for (let i = 0; i < rows.length; i++) {
    const merged = {
      county: WARD_COUNTY,
      constituency: WARD_CONSTITUENCY,
      ward: WARD_NAME,
      status: "ACTIVE",
      consentGiven: true,
      ...(rows[i] as Record<string, unknown>),
    };
    const parsed = memberInputSchema.safeParse(merged);
    const rowNum = i + 2; // account for header row
    if (!parsed.success) {
      results.push({
        row: rowNum,
        name: String((rows[i] as Record<string, unknown>)?.fullName ?? ""),
        status: "error",
        message: parsed.error.issues[0]?.message ?? "Invalid row",
      });
      continue;
    }
    const d: MemberInput = parsed.data;
    // Ward-scoped system: force canonical geography, match station case-insensitively
    const stationKey = (d.pollingStation ?? "").trim().toLowerCase();
    const station = POLLING_STATIONS.find((s) => s.toLowerCase() === stationKey) ?? null;
    if (!station) {
      results.push({
        row: rowNum,
        name: d.fullName,
        status: "error",
        message: `Unknown polling station "${d.pollingStation ?? ""}" — must match one of the ${POLLING_STATIONS.length} Kiamaina Ward centres`,
      });
      continue;
    }
    d.county = WARD_COUNTY;
    d.constituency = WARD_CONSTITUENCY;
    d.ward = WARD_NAME;
    d.pollingStation = station;
    const phone = normalizePhone(d.phone);

    const dup = await prisma.member.findFirst({
      where: {
        deletedAt: null,
        OR: [{ phone }, { phone: d.phone }, ...(d.idNumber ? [{ idNumber: d.idNumber }] : [])],
      },
      select: { fullName: true },
    });
    if (dup) {
      results.push({ row: rowNum, name: d.fullName, status: "duplicate", message: `Duplicate of ${dup.fullName}` });
      continue;
    }

    await prisma.member.create({
      data: {
        fullName: d.fullName,
        phone,
        idNumber: d.idNumber || null,
        county: d.county,
        constituency: d.constituency,
        ward: d.ward,
        pollingStation: station,
        status: d.status,
        recordStatus: "COMPLETE",
        consentGiven: true,
        consentAt: new Date(),
        consentText: "Imported record — consent verified offline",
        source: "IMPORT",
        registeredById: user?.id ?? null,
      },
    });
    created++;
    results.push({ row: rowNum, name: d.fullName, status: "created" });
  }

  await auditLog({
    userId: user?.id,
    action: "MEMBERS_IMPORT",
    entity: "Member",
    details: { total: rows.length, created, duplicates: results.filter((r) => r.status === "duplicate").length, errors: results.filter((r) => r.status === "error").length },
  });
  revalidatePath("/members");
  revalidatePath("/dashboard");
  return { ok: true, results };
}
