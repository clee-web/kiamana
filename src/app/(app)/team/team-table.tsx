import { prisma } from "@/lib/db";
import { TeamRow } from "./team-row";

export function TeamTable({
  users,
  currentUserId,
}: {
  users: {
    id: string; name: string; email: string; role: string; roleLabel: string;
    isActive: boolean; lastLoginAt: Date | null; createdAt: Date;
    membersCount: number; followUpsCount: number;
  }[];
  currentUserId: string;
}) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="th">Name</th>
              <th className="th">Role</th>
              <th className="th">Status</th>
              <th className="th">Activity</th>
              <th className="th">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <TeamRow key={u.id} user={u} isSelf={u.id === currentUserId} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
