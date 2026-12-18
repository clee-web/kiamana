import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { ReportExport } from "./report-export";
import { POLLING_STATIONS, WARD_CONSTITUENCY, WARD_COUNTY, WARD_NAME, WARD_CODE } from "@/lib/geo";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; station?: string }>;
}) {
  await requirePermission("reports.view");
  const sp = await searchParams;
  const settings = await getSettings();

  const to = sp.to ? new Date(sp.to + "T23:59:59") : new Date();
  const from = sp.from ? new Date(sp.from + "T00:00:00") : new Date(to.getTime() - 365 * 24 * 60 * 60 * 1000);
  const station = sp.station ?? "";

  const baseWhere = {
    deletedAt: null,
    ward: WARD_NAME,
    ...(station ? { pollingStation: station } : {}),
  };
  const periodWhere = { ...baseWhere, registeredAt: { gte: from, lte: to } };

  const [totalAll, totalPeriod, byStationAll, byStationPeriod, byStatusPeriod, monthly] =
    await Promise.all([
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
  const stationRows: { station: string; total: number; period: number }[] = POLLING_STATIONS.map((name) => ({
    station: name,
    total: allMap.get(name) ?? 0,
    period: periodMap.get(name) ?? 0,
  })).sort((a, b) => b.period - a.period || b.total - a.total);
  const unassigned = (allMap.get("Unassigned") ?? 0) + 0;
  const unassignedPeriod = periodMap.get("Unassigned") ?? 0;
  if (unassigned > 0 || unassignedPeriod > 0) {
    stationRows.push({ station: "Unassigned / legacy", total: unassigned, period: unassignedPeriod });
  }

  const monthMap = new Map<string, number>();
  for (const m of monthly) {
    const key = `${m.registeredAt.getFullYear()}-${String(m.registeredAt.getMonth() + 1).padStart(2, "0")}`;
    monthMap.set(key, (monthMap.get(key) ?? 0) + m._count._all);
  }
  const monthlySeries = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, count]) => ({ month, count }));

  const qs = new URLSearchParams();
  if (sp.from) qs.set("from", sp.from);
  if (sp.to) qs.set("to", sp.to);
  if (station) qs.set("station", station);

  const exportData = {
    orgName: settings.orgName,
    ward: `${WARD_NAME} Ward, ${WARD_CONSTITUENCY} Constituency, ${WARD_COUNTY} County (Code ${WARD_CODE})`,
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
    station: station || "All polling stations",
    totalAll,
    totalPeriod,
    stationRows,
    statusRows: byStatusPeriod.map((s) => ({ name: s.status, count: s._count._all })),
    monthlySeries,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports & Analytics</h1>
          <p className="text-sm text-slate-500">
            {WARD_NAME} Ward ({WARD_CODE}) · {WARD_CONSTITUENCY}, {WARD_COUNTY} — aggregate polling-station statistics.
          </p>
        </div>
        <ReportExport data={exportData} queryString={qs.toString()} />
      </div>

      <form method="GET" className="card p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="label">From</label>
          <input type="date" name="from" defaultValue={sp.from} className="input !w-auto" />
        </div>
        <div>
          <label className="label">To</label>
          <input type="date" name="to" defaultValue={sp.to} className="input !w-auto" />
        </div>
        <div>
          <label className="label">Polling Station</label>
          <select name="station" defaultValue={station} className="input !w-64">
            <option value="">All stations</option>
            {POLLING_STATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <button className="btn-primary">Apply</button>
        <a href="/reports" className="btn-ghost">Reset</a>
      </form>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat label="Total Members" value={totalAll} />
        <Stat label="In Period" value={totalPeriod} />
        <Stat label="Polling Stations" value={POLLING_STATIONS.length} />
        <Stat label="Avg per Station" value={station ? 0 : totalAll ? Math.round(totalAll / POLLING_STATIONS.length) : 0} />
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="font-semibold text-slate-900">Members by Polling Station</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">#</th>
                <th className="th">Polling Station</th>
                <th className="th">Total</th>
                <th className="th">In period</th>
                <th className="th">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stationRows.map((r, i) => (
                <tr key={r.station} className="hover:bg-slate-50">
                  <td className="td text-slate-400">{i + 1}</td>
                  <td className="td font-medium">{r.station}</td>
                  <td className="td">{r.total.toLocaleString()}</td>
                  <td className="td">{r.period.toLocaleString()}</td>
                  <td className="td text-xs text-slate-500">{totalAll ? ((r.total / totalAll) * 100).toFixed(1) : 0}%</td>
                </tr>
              ))}
              {stationRows.every((r) => r.total === 0) && (
                <tr><td colSpan={5} className="td text-center text-slate-400 py-8">No registrations yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold text-slate-900 mb-4">Monthly Registrations (year to date)</h2>
        <div className="flex items-end gap-2 h-40">
          {monthlySeries.map((m) => {
            const max = Math.max(...monthlySeries.map((x) => x.count), 1);
            return (
              <div key={m.month} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[10px] text-slate-500">{m.count}</span>
                <div className="w-full bg-emerald-600 rounded-t" style={{ height: `${(m.count / max) * 120}px` }} />
                <span className="text-[10px] text-slate-400">{m.month.slice(5)}</span>
              </div>
            );
          })}
          {monthlySeries.length === 0 && <p className="text-sm text-slate-400">No registrations this year.</p>}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-slate-900 mt-1">{value.toLocaleString()}</p>
    </div>
  );
}
