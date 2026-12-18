import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { POLLING_STATIONS, WARD_CONSTITUENCY, WARD_COUNTY, WARD_NAME, WARD_CODE } from "@/lib/geo";
import { DashboardCharts } from "./dashboard-charts";

export const dynamic = "force-dynamic";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const settings = await getSettings();

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  const [
    totalMembers,
    newThisMonth,
    newThisYear,
    activeMembers,
    incompleteRecords,
    pendingVerification,
    openFollowUps,
    totalStaff,
    recentMembers,
    registrationsByDay,
    byCounty,
    byStatus,
    byRecordStatus,
    byStation,
  ] = await Promise.all([
    prisma.member.count({ where: { deletedAt: null } }),
    prisma.member.count({ where: { deletedAt: null, registeredAt: { gte: startOfMonth } } }),
    prisma.member.count({ where: { deletedAt: null, registeredAt: { gte: startOfYear } } }),
    prisma.member.count({ where: { deletedAt: null, status: "ACTIVE" } }),
    prisma.member.count({ where: { deletedAt: null, recordStatus: "INCOMPLETE" } }),
    prisma.member.count({ where: { deletedAt: null, recordStatus: "PENDING_VERIFICATION" } }),
    prisma.followUp.count({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } } }),
    prisma.user.count({ where: { isActive: true } }),
    prisma.member.findMany({
      where: { deletedAt: null },
      orderBy: { registeredAt: "desc" },
      take: 8,
      select: { id: true, fullName: true, county: true, registeredAt: true, recordStatus: true },
    }),
    prisma.member.groupBy({
      by: ["registeredAt"],
      where: { deletedAt: null, registeredAt: { gte: thirtyDaysAgo } },
      _count: { _all: true },
    }),
    prisma.member.groupBy({
      by: ["county"],
      where: { deletedAt: null },
      _count: { _all: true },
      orderBy: { _count: { county: "desc" } },
      take: 10,
    }),
    prisma.member.groupBy({
      by: ["status"],
      where: { deletedAt: null },
      _count: { _all: true },
    }),
    prisma.member.groupBy({
      by: ["recordStatus"],
      where: { deletedAt: null },
      _count: { _all: true },
    }),
    prisma.member.groupBy({
      by: ["pollingStation"],
      where: { deletedAt: null },
      _count: { _all: true },
      orderBy: { _count: { pollingStation: "desc" } },
    }),
  ]);

  // Build last-30-days series
  const dayMap = new Map<string, number>();
  for (const g of registrationsByDay) {
    const key = g.registeredAt.toISOString().slice(0, 10);
    dayMap.set(key, (dayMap.get(key) ?? 0) + g._count._all);
  }
  const dailySeries = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(thirtyDaysAgo.getTime() + i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    return { date: key.slice(5), count: dayMap.get(key) ?? 0 };
  });

  const target = settings.registrationTarget || 0;
  const progress = target > 0 ? Math.min(100, Math.round((totalMembers / target) * 100)) : 0;

  const cards = [
    { label: "Total Members", value: totalMembers, sub: `${newThisYear} this year`, tone: "text-emerald-700" },
    { label: "New This Month", value: newThisMonth, sub: "registrations", tone: "text-blue-700" },
    { label: "Active", value: activeMembers, sub: `${incompleteRecords} incomplete`, tone: "text-slate-700" },
    { label: "Open Follow-ups", value: openFollowUps, sub: `${pendingVerification} pending verification`, tone: "text-amber-700" },
    { label: "Registration Team", value: totalStaff, sub: "active personnel", tone: "text-violet-700" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500">Welcome back, {user.name}</p>
          <p className="text-xs text-slate-400 mt-0.5">
            {WARD_NAME} Ward · {WARD_CONSTITUENCY} Constituency · {WARD_COUNTY} County · Code {WARD_CODE} · {POLLING_STATIONS.length} polling stations
          </p>
        </div>
        <a href="/register" target="_blank" className="btn-secondary text-sm">Open public registration ↗</a>
      </div>

      {sp.denied === "1" && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
          You don&apos;t have permission to access that page.
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-4">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{c.label}</p>
            <p className={`text-2xl font-bold mt-1 ${c.tone}`}>{c.value.toLocaleString()}</p>
            <p className="text-xs text-slate-400 mt-1">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Target progress */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold text-slate-900">Registration Progress</h2>
          <span className="text-sm text-slate-500">{totalMembers.toLocaleString()} / {target.toLocaleString()} target</span>
        </div>
        <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full bg-emerald-600 rounded-full transition-all" style={{ width: `${progress}%` }} />
        </div>
        <p className="text-xs text-slate-500 mt-2">{progress}% of organizational target reached</p>
      </div>

      <DashboardCharts
        dailySeries={dailySeries}
        byCounty={byCounty.map((c) => ({ name: c.county, count: c._count._all }))}
        byStatus={byStatus.map((s) => ({ name: s.status, count: s._count._all }))}
        byRecordStatus={byRecordStatus.map((s) => ({ name: s.recordStatus.replace(/_/g, " "), count: s._count._all }))}
      />

      {/* Polling station breakdown */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="font-semibold text-slate-900">Registrations by Polling Station</h2>
          <p className="text-xs text-slate-500">{WARD_NAME} Ward · {POLLING_STATIONS.length} centres</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">#</th>
                <th className="th">Polling Station</th>
                <th className="th">Members</th>
                <th className="th">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {POLLING_STATIONS.map((station, i) => {
                const count = byStation.find((s) => s.pollingStation === station)?._count._all ?? 0;
                return (
                  <tr key={station} className="hover:bg-slate-50">
                    <td className="td text-slate-400">{i + 1}</td>
                    <td className="td font-medium text-slate-800">{station}</td>
                    <td className="td font-semibold">{count.toLocaleString()}</td>
                    <td className="td">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-24 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full bg-emerald-600" style={{ width: `${totalMembers ? (count / totalMembers) * 100 : 0}%` }} />
                        </div>
                        <span className="text-xs text-slate-500">{totalMembers ? ((count / totalMembers) * 100).toFixed(1) : 0}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent registrations */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Recent Registrations</h2>
          <a href="/members" className="text-sm text-emerald-700 hover:underline">View all</a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Name</th>
                <th className="th">Location</th>
                <th className="th">Registered</th>
                <th className="th">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentMembers.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50">
                  <td className="td font-medium text-slate-900">{m.fullName}</td>
                  <td className="td">{m.county}</td>
                  <td className="td">{m.registeredAt.toLocaleDateString()}</td>
                  <td className="td">
                    <span className={`badge ${m.recordStatus === "COMPLETE" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {m.recordStatus.replace(/_/g, " ")}
                    </span>
                  </td>
                </tr>
              ))}
              {recentMembers.length === 0 && (
                <tr><td colSpan={4} className="td text-center text-slate-400 py-8">No members registered yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
