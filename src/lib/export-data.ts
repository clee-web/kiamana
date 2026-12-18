import { prisma } from "./db";

export function parseMemberFilters(sp: URLSearchParams) {
  const q = sp.get("q")?.trim() ?? "";
  const county = sp.get("county") ?? "";
  const station = sp.get("station") ?? "";
  const status = sp.get("status") ?? "";
  const recordStatus = sp.get("recordStatus") ?? "";
  const deleted = sp.get("deleted") === "1";

  return {
    ...(deleted ? { deletedAt: { not: null } } : { deletedAt: null }),
    ...(q
      ? {
          OR: [
            { fullName: { contains: q } },
            { phone: { contains: q } },
            { county: { contains: q } },
            { constituency: { contains: q } },
            { ward: { contains: q } },
          ],
        }
      : {}),
    ...(county ? { county } : {}),
    ...(station ? { pollingStation: station } : {}),
    ...(status ? { status: status as never } : {}),
    ...(recordStatus ? { recordStatus: recordStatus as never } : {}),
  };
}

export async function memberExportRows(where: ReturnType<typeof parseMemberFilters>) {
  return prisma.member.findMany({
    where,
    orderBy: { registeredAt: "desc" },
    include: { registeredBy: { select: { name: true } } },
    take: 50000,
  });
}

export const MEMBER_HEADERS = [
  "Full Name", "Phone", "National ID", "County", "Constituency", "Ward",
  "Polling Station", "Status", "Record Status", "Consent Given", "Consent Date",
  "Registered At", "Registered By", "Channel", "Deleted At",
] as const;

export function memberToRow(m: {
  fullName: string; phone: string; idNumber: string | null;
  county: string; constituency: string; ward: string; pollingStation: string | null;
  status: string; recordStatus: string; consentGiven: boolean; consentAt: Date | null;
  source: string;
  registeredAt: Date; deletedAt: Date | null;
  registeredBy?: { name: string } | null;
}) {
  return [
    m.fullName, m.phone, m.idNumber ?? "", m.county, m.constituency, m.ward,
    m.pollingStation ?? "", m.status, m.recordStatus, m.consentGiven ? "Yes" : "No",
    m.consentAt?.toISOString().slice(0, 10) ?? "",
    m.registeredAt.toISOString(), m.registeredBy?.name ?? "Self-registration",
    m.source, m.deletedAt?.toISOString() ?? "",
  ];
}
