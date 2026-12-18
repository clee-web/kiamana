import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { TeamTable } from "./team-table";
import { NewUserForm } from "./new-user-form";

export const dynamic = "force-dynamic";

const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: "Super Administrator",
  ADMIN: "Administrator",
  TEAM_MANAGER: "Team Manager",
  REGISTRATION_OFFICER: "Registration Officer",
};

export default async function TeamPage() {
  const me = await requirePermission("team.manage");
  const users = await prisma.user.findMany({
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    select: {
      id: true, name: true, email: true, role: true, isActive: true,
      lastLoginAt: true, createdAt: true,
      _count: { select: { members: true, followUps: true } },
    },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Team Management</h1>
        <p className="text-sm text-slate-500">Manage authorized registration personnel, roles and account status.</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <TeamTable
            currentUserId={me.id}
            users={users.map((u) => ({
              ...u,
              roleLabel: ROLE_LABEL[u.role] ?? u.role,
              membersCount: u._count.members,
              followUpsCount: u._count.followUps,
            }))}
          />
        </div>
        <div>
          <NewUserForm />
        </div>
      </div>
    </div>
  );
}
