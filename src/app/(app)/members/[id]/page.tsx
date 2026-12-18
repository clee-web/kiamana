import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission, userCan } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { MemberForm } from "../member-form";
import { StatusBadge } from "@/components/status-badge";
import { MemberActions } from "./member-actions";
import { FollowUpForm } from "./follow-up-form";

export const dynamic = "force-dynamic";

export default async function MemberDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePermission("members.view");
  const canEdit = userCan(user, "members.edit");
  const canDelete = userCan(user, "members.delete");
  const canFollowups = userCan(user, "followups.manage");

  const member = await prisma.member.findUnique({
    where: { id },
    include: {
      registeredBy: { select: { name: true, email: true } },
      followUps: {
        orderBy: { createdAt: "desc" },
        include: { assignedTo: { select: { name: true } } },
      },
    },
  });
  if (!member) notFound();

  const officers = await prisma.user.findMany({
    where: { isActive: true },
    select: { id: true, name: true, role: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/members" className="text-sm text-slate-500 hover:text-slate-700">← Back to members</Link>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">{member.fullName}</h1>
          <div className="flex gap-2 mt-2">
            <StatusBadge status={member.recordStatus} />
            <StatusBadge status={member.status} />
            {member.deletedAt && <span className="badge bg-red-100 text-red-800">DELETED</span>}
          </div>
        </div>
        <MemberActions memberId={member.id} recordStatus={member.recordStatus} deleted={!!member.deletedAt} canEdit={canEdit} canDelete={canDelete} />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-4">Personal Information</h2>
          <dl className="space-y-3 text-sm">
            <Row label="Phone" value={member.phone} />
            <Row label="National ID" value={member.idNumber ? maskId(member.idNumber) : "Not provided"} />
            <Row label="County" value={member.county} />
            <Row label="Constituency" value={member.constituency} />
            <Row label="Ward" value={member.ward} />
            <Row label="Polling Station" value={member.pollingStation ?? "—"} />
          </dl>
        </div>
        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-4">Registration Details</h2>
          <dl className="space-y-3 text-sm">
            <Row label="Registered" value={member.registeredAt.toLocaleString()} />
            <Row label="Registered by" value={member.registeredBy ? `${member.registeredBy.name} (${member.registeredBy.email})` : member.source === "REFERRAL" ? "Referral link" : "Self-registration"} />
            <Row label="Channel" value={{ SELF: "Public self-registration", REFERRAL: "Staff referral link", ADMIN: "Staff-assisted", IMPORT: "Bulk import" }[member.source] ?? member.source} />
            <Row label="Consent given" value={member.consentGiven ? `Yes — ${member.consentAt?.toLocaleDateString() ?? ""}` : "No"} />
            <Row label="Last updated" value={member.updatedAt.toLocaleString()} />
            {member.deletedAt && <Row label="Deleted at" value={member.deletedAt.toLocaleString()} />}
          </dl>
        </div>
      </div>

      {canEdit && !member.deletedAt && (
        <div>
          <h2 className="font-semibold text-slate-900 mb-3">Edit Record</h2>
          <MemberForm
            mode="edit"
            member={{
              id: member.id,
              fullName: member.fullName,
              phone: member.phone,
              idNumber: member.idNumber,
              county: member.county,
              constituency: member.constituency,
              ward: member.ward,
              pollingStation: member.pollingStation,
              status: member.status,
              recordStatus: member.recordStatus,
            }}
          />
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between relative">
          <h2 className="font-semibold text-slate-900">Follow-up History</h2>
          {canFollowups && <FollowUpForm memberId={member.id} officers={officers} />}
        </div>
        <div className="divide-y divide-slate-100">
          {member.followUps.map((f) => (
            <div key={f.id} className="px-5 py-3 text-sm flex flex-wrap items-center gap-3">
              <StatusBadge status={f.status} />
              <span className="font-medium text-slate-800">{f.type.replace(/_/g, " ")}</span>
              <span className="text-slate-500">→ {f.assignedTo?.name ?? "Unassigned"}</span>
              {f.notes && <span className="text-slate-500 italic">“{f.notes}”</span>}
              <span className="ml-auto text-xs text-slate-400">{f.createdAt.toLocaleDateString()}</span>
            </div>
          ))}
          {member.followUps.length === 0 && (
            <p className="px-5 py-6 text-sm text-slate-400">No follow-ups for this member.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-slate-900 font-medium text-right">{value}</dd>
    </div>
  );
}

function maskId(id: string) {
  return id.length <= 4 ? "••••" : `${"•".repeat(id.length - 4)}${id.slice(-4)}`;
}
