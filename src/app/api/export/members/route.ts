import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getCurrentUser, userCan } from "@/lib/auth";
import { memberExportRows, MEMBER_HEADERS, memberToRow, parseMemberFilters } from "@/lib/export-data";
import { auditLog } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !userCan(user, "members.export")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const format = req.nextUrl.searchParams.get("format") ?? "csv";
  const where = parseMemberFilters(req.nextUrl.searchParams);
  const members = await memberExportRows(where);
  const rows = members.map(memberToRow);

  await auditLog({
    userId: user.id,
    action: "MEMBERS_EXPORT",
    entity: "Member",
    details: { format, count: rows.length },
  });

  if (format === "xlsx") {
    const ws = XLSX.utils.aoa_to_sheet([MEMBER_HEADERS as unknown as string[], ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Members");
    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="members-${Date.now()}.xlsx"`,
      },
    });
  }

  // CSV with escaping
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [MEMBER_HEADERS.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="members-${Date.now()}.csv"`,
      "Content-Length": String(Buffer.byteLength(csv)),
    },
  });
}
