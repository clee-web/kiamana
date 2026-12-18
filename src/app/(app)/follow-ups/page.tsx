import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { FollowUpRow } from "./follow-up-row";

export const dynamic = "force-dynamic";

export default async function FollowUpsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; type?: string }>;
}) {
  await requirePermission("followups.view");
  const sp = await searchParams;
  const status = sp.status ?? "";
  const type = sp.type ?? "";

  const followUps = await prisma.followUp.findMany({
    where: {
      ...(status ? { status: status as never } : { status: { in: ["OPEN", "IN_PROGRESS"] } }),
      ...(type ? { type: type as never } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      member: { select: { id: true, fullName: true, phone: true, county: true, recordStatus: true, deletedAt: true } },
      assignedTo: { select: { id: true, name: true } },
    },
  });

  const officers = await prisma.user.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Administrative Follow-ups</h1>
        <p className="text-sm text-slate-500">Incomplete records, corrections, verifications and deletion requests.</p>
      </div>

      <form method="GET" className="card p-4 flex flex-wrap gap-3">
        <select name="status" defaultValue={status} className="input !w-auto">
          <option value="">Open & in progress</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="RESOLVED">Resolved</option>
        </select>
        <select name="type" defaultValue={type} className="input !w-auto">
          <option value="">All types</option>
          <option value="INCOMPLETE_RECORD">Incomplete record</option>
          <option value="CORRECTION">Correction</option>
          <option value="VERIFICATION">Verification</option>
          <option value="DELETION">Deletion</option>
        </select>
        <button className="btn-primary">Filter</button>
      </form>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="th">Member</th>
                <th className="th">Type</th>
                <th className="th">Status</th>
                <th className="th">Assigned to</th>
                <th className="th">Notes</th>
                <th className="th">Created</th>
                <th className="th">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {followUps.map((f) => (
                <FollowUpRow key={f.id} followUp={f} officers={officers} />
              ))}
              {followUps.length === 0 && (
                <tr><td colSpan={7} className="td text-center text-slate-400 py-10">No follow-ups found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

