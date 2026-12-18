import { requirePermission } from "@/lib/auth";
import { MemberForm } from "../member-form";

export const dynamic = "force-dynamic";

export default async function NewMemberPage() {
  await requirePermission("members.create");
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Add Member</h1>
      <p className="text-sm text-slate-500 mb-6">Register a member on behalf of an applicant. Duplicate phone numbers and ID numbers are rejected.</p>
      <MemberForm mode="create" />
    </div>
  );
}
