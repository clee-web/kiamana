import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ entity?: string; page?: string }>;
}) {
  await requirePermission("audit.view");
  const sp = await searchParams;
  const entity = sp.entity ?? "";
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const PAGE_SIZE = 50;

  const where = entity ? { entity } : {};
  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { user: { select: { name: true, email: true } } },
    }),
    prisma.auditLog.count({ where }),
  ]);
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const entities = await prisma.auditLog.groupBy({ by: ["entity"], _count: true });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Audit Log</h1>
        <p className="text-sm text-slate-500">{total.toLocaleString()} recorded actions — accountability trail.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href="/audit" className={`badge !px-3 !py-1.5 ${!entity ? "bg-emerald-700 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>All</Link>
        {entities.map((e) => (
          <Link
            key={e.entity}
            href={`/audit?entity=${e.entity}`}
            className={`badge !px-3 !py-1.5 ${entity === e.entity ? "bg-emerald-700 text-white" : "bg-white border border-slate-200 text-slate-600"}`}
          >
            {e.entity} ({e._count})
          </Link>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="th">Time</th>
                <th className="th">User</th>
                <th className="th">Action</th>
                <th className="th">Entity</th>
                <th className="th">Details</th>
                <th className="th">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50">
                  <td className="td text-xs whitespace-nowrap">{l.createdAt.toLocaleString()}</td>
                  <td className="td text-xs">{l.user ? `${l.user.name}` : <span className="text-slate-400">system/public</span>}</td>
                  <td className="td"><span className="badge bg-slate-100 text-slate-700 font-mono !text-[11px]">{l.action}</span></td>
                  <td className="td text-xs">{l.entity}{l.entityId ? ` · ${l.entityId.slice(-6)}` : ""}</td>
                  <td className="td text-xs max-w-[280px] truncate font-mono" title={l.details ?? ""}>{l.details ?? "—"}</td>
                  <td className="td text-xs text-slate-400">{l.ip ?? "—"}</td>
                </tr>
              ))}
              {logs.length === 0 && <tr><td colSpan={6} className="td text-center text-slate-400 py-10">No audit entries</td></tr>}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 text-sm">
            <span className="text-slate-500">Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              {page > 1 && <Link className="btn-secondary !px-3 !py-1.5" href={`/audit?entity=${entity}&page=${page - 1}`}>← Prev</Link>}
              {page < totalPages && <Link className="btn-secondary !px-3 !py-1.5" href={`/audit?entity=${entity}&page=${page + 1}`}>Next →</Link>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
