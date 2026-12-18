import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { POLLING_STATIONS } from "@/lib/geo";
import { StatusBadge } from "@/components/status-badge";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

export default async function MembersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; station?: string; status?: string; recordStatus?: string; page?: string; deleted?: string }>;
}) {
  await requirePermission("members.view");
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const q = sp.q?.trim() ?? "";
  const station = sp.station ?? "";
  const status = sp.status ?? "";
  const recordStatus = sp.recordStatus ?? "";
  const showDeleted = sp.deleted === "1";

  const where = {
    ...(showDeleted ? { deletedAt: { not: null } } : { deletedAt: null }),
    ...(q
      ? {
          OR: [
            { fullName: { contains: q } },
            { phone: { contains: q } },
            { county: { contains: q } },
            { constituency: { contains: q } },
            { ward: { contains: q } },
            { pollingStation: { contains: q } },
          ],
        }
      : {}),
    ...(station ? { pollingStation: station } : {}),
    ...(status ? { status: status as never } : {}),
    ...(recordStatus ? { recordStatus: recordStatus as never } : {}),
  };

  const [members, total] = await Promise.all([
    prisma.member.findMany({
      where,
      orderBy: { registeredAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { registeredBy: { select: { name: true } } },
    }),
    prisma.member.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const baseParams = new URLSearchParams();
  if (q) baseParams.set("q", q);
  if (station) baseParams.set("station", station);
  if (status) baseParams.set("status", status);
  if (recordStatus) baseParams.set("recordStatus", recordStatus);
  if (showDeleted) baseParams.set("deleted", "1");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Members</h1>
          <p className="text-sm text-slate-500">{total.toLocaleString()} record{total === 1 ? "" : "s"}</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/members?${baseParams.toString()}&deleted=${showDeleted ? "0" : "1"}`} className="btn-secondary text-sm">
            {showDeleted ? "← Back to active" : "View deleted"}
          </Link>
          <a href={`/api/export/members?format=csv&${baseParams.toString()}`} className="btn-secondary text-sm">Export CSV</a>
          <a href={`/api/export/members?format=xlsx&${baseParams.toString()}`} className="btn-secondary text-sm">Export Excel</a>
          <Link href="/members/new" className="btn-primary text-sm">+ Add Member</Link>
        </div>
      </div>

      {/* Filters */}
      <form method="GET" className="card p-4 grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <input name="q" defaultValue={q} placeholder="Search name, phone, location…" className="input" />
        <select name="station" defaultValue={station} className="input">
          <option value="">All polling stations</option>
          {POLLING_STATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select name="status" defaultValue={status} className="input">
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
        <select name="recordStatus" defaultValue={recordStatus} className="input">
          <option value="">All record states</option>
          {["COMPLETE", "INCOMPLETE", "PENDING_VERIFICATION", "CORRECTION_REQUESTED", "DELETION_REQUESTED"].map((s) => (
            <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
          ))}
        </select>
        {showDeleted && <input type="hidden" name="deleted" value="1" />}
        <button className="btn-primary">Filter</button>
      </form>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="th">Name</th>
                <th className="th">Phone</th>
                <th className="th">Location</th>
                <th className="th">Registered</th>
                <th className="th">By</th>
                <th className="th">Record Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {members.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50">
                  <td className="td">
                    <Link href={`/members/${m.id}`} className="font-medium text-emerald-800 hover:underline">
                      {m.fullName}
                    </Link>
                  </td>
                  <td className="td">{m.phone}</td>
                  <td className="td text-xs">{m.pollingStation ?? m.ward}, {m.constituency}, {m.county}</td>
                  <td className="td">{m.registeredAt.toLocaleDateString()}</td>
                  <td className="td">{m.registeredBy?.name ?? "Self"}</td>
                  <td className="td">
                    <StatusBadge status={m.recordStatus} />
                  </td>
                </tr>
              ))}
              {members.length === 0 && (
                <tr><td colSpan={6} className="td text-center text-slate-400 py-10">No members found</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 text-sm">
            <span className="text-slate-500">Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link className="btn-secondary !px-3 !py-1.5" href={`/members?${new URLSearchParams({ ...Object.fromEntries(baseParams), page: String(page - 1) }).toString()}`}>← Prev</Link>
              )}
              {page < totalPages && (
                <Link className="btn-secondary !px-3 !py-1.5" href={`/members?${new URLSearchParams({ ...Object.fromEntries(baseParams), page: String(page + 1) }).toString()}`}>Next →</Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

