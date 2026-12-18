import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getCurrentUser, userCan } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { auditLog } from "@/lib/audit";
import { getSettings } from "@/lib/settings";
import { POLLING_STATIONS, WARD_CONSTITUENCY, WARD_COUNTY, WARD_NAME, WARD_CODE } from "@/lib/geo";

function csvEscape(v: unknown) {
  return `"${String(v ?? "").replace(/"/g, '""')}"`;
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !userCan(user, "reports.view")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const format = sp.get("format") ?? "csv";
  const to = sp.get("to") ? new Date(sp.get("to")! + "T23:59:59") : new Date();
  const from = sp.get("from") ? new Date(sp.get("from")! + "T00:00:00") : new Date(to.getTime() - 365 * 86400000);
  const station = sp.get("station") ?? "";
  const settings = await getSettings();

  const baseWhere = { deletedAt: null, ward: WARD_NAME, ...(station ? { pollingStation: station } : {}) };
  const periodWhere = { ...baseWhere, registeredAt: { gte: from, lte: to } };

  const [totalAll, totalPeriod, byStationAll, byStationPeriod, byStatusPeriod, monthly] = await Promise.all([
    prisma.member.count({ where: baseWhere }),
    prisma.member.count({ where: periodWhere }),
    prisma.member.groupBy({ by: ["pollingStation"], where: baseWhere, _count: { _all: true } }),
    prisma.member.groupBy({ by: ["pollingStation"], where: periodWhere, _count: { _all: true } }),
    prisma.member.groupBy({ by: ["status"], where: periodWhere, _count: { _all: true } }),
    prisma.member.groupBy({
      by: ["registeredAt"],
      where: { ...baseWhere, registeredAt: { gte: new Date(to.getFullYear(), 0, 1) } },
      _count: { _all: true },
    }),
  ]);

  const allMap = new Map(byStationAll.map((s) => [s.pollingStation ?? "Unassigned", s._count._all]));
  const periodMap = new Map(byStationPeriod.map((s) => [s.pollingStation ?? "Unassigned", s._count._all]));
  const stationRows: (string | number)[][] = [
    ["Polling Station", "Total", "In period"],
    ...POLLING_STATIONS.map((name) => [name, allMap.get(name) ?? 0, periodMap.get(name) ?? 0]),
  ];
  const unassigned = allMap.get("Unassigned") ?? 0;
  if (unassigned > 0) stationRows.push(["Unassigned / legacy", unassigned, periodMap.get("Unassigned") ?? 0]);

  const monthMap = new Map<string, number>();
  for (const m of monthly) {
    const key = `${m.registeredAt.getFullYear()}-${String(m.registeredAt.getMonth() + 1).padStart(2, "0")}`;
    monthMap.set(key, (monthMap.get(key) ?? 0) + m._count._all);
  }
  const monthlyRows = Array.from(monthMap.entries()).sort(([a], [b]) => a.localeCompare(b));

  const sheets: { name: string; rows: (string | number)[][] }[] = [
    {
      name: "Summary",
      rows: [
        ["Organization", settings.orgName],
        ["Ward", `${WARD_NAME} Ward (${WARD_CODE}), ${WARD_CONSTITUENCY} Constituency, ${WARD_COUNTY} County`],
        ["Report period", `${from.toISOString().slice(0, 10)} to ${to.toISOString().slice(0, 10)}`],
        ["Polling station filter", station || "All"],
        ["Total members", totalAll],
        ["Members in period", totalPeriod],
        ["Generated at", new Date().toISOString()],
      ],
    },
    { name: "By Polling Station", rows: stationRows },
    {
      name: "By Status",
      rows: [["Status", "Count"], ...byStatusPeriod.map((s) => [s.status, s._count._all])],
    },
    {
      name: "Monthly",
      rows: [["Month", "Registrations"], ...monthlyRows],
    },
  ];

  await auditLog({
    userId: user.id,
    action: "REPORT_EXPORT",
    entity: "Report",
    details: { format, from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10), station },
  });

  const filename = `kiamaina-report-${from.toISOString().slice(0, 10)}_${to.toISOString().slice(0, 10)}`;

  if (format === "xlsx") {
    const wb = XLSX.utils.book_new();
    for (const s of sheets) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s.rows), s.name.slice(0, 31));
    }
    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}.xlsx"`,
      },
    });
  }

  const lines: string[] = [];
  for (const s of sheets) {
    lines.push(`## ${s.name}`);
    for (const r of s.rows) lines.push(r.map(csvEscape).join(","));
    lines.push("");
  }
  const csv = lines.join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}.csv"`,
    },
  });
}
