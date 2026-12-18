"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateUser } from "@/lib/actions/team";

export function TeamRow({
  user,
  isSelf,
}: {
  user: {
    id: string; name: string; email: string; role: string; roleLabel: string;
    isActive: boolean; lastLoginAt: Date | null;
    membersCount: number; followUpsCount: number;
  };
  isSelf: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function run(patch: Parameters<typeof updateUser>[1]) {
    setError(null);
    startTransition(async () => {
      const res = await updateUser(user.id, patch);
      if (!res.ok) setError(res.error ?? "Failed");
      setEditing(false);
      router.refresh();
    });
  }

  const roles = ["SUPER_ADMIN", "ADMIN", "TEAM_MANAGER", "REGISTRATION_OFFICER"];
  const roleLabel = (r: string) => r.replace(/_/g, " ");

  return (
    <tr className="hover:bg-slate-50 align-top">
      <td className="td">
        <p className="font-medium text-slate-900">{user.name} {isSelf && <span className="text-xs text-slate-400">(you)</span>}</p>
        <p className="text-xs text-slate-500">{user.email}</p>
        <p className="text-xs text-slate-400 mt-1">{user.membersCount} members · {user.followUpsCount} follow-ups</p>
      </td>
      <td className="td">
        {editing ? (
          <select
            className="input !py-1 !px-2 !text-xs !w-auto"
            defaultValue={user.role}
            onChange={(e) => run({ role: e.target.value })}
            disabled={pending}
          >
            {roles.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}
          </select>
        ) : (
          <span className="badge bg-slate-100 text-slate-700">{user.roleLabel}</span>
        )}
      </td>
      <td className="td">
        <span className={`badge ${user.isActive ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-500"}`}>
          {user.isActive ? "Active" : "Deactivated"}
        </span>
      </td>
      <td className="td text-xs text-slate-500">
        Last login: {user.lastLoginAt ? user.lastLoginAt.toLocaleString() : "Never"}
      </td>
      <td className="td">
        <div className="flex flex-col gap-1">
          <div className="flex gap-1">
            <button onClick={() => setEditing((v) => !v)} className="btn-ghost !px-2.5 !py-1 !text-xs" disabled={pending}>
              {editing ? "Done" : "Edit role"}
            </button>
            {!isSelf && (
              <button
                onClick={() => {
                  if (confirm(`${user.isActive ? "Deactivate" : "Activate"} ${user.name}?`)) {
                    run({ isActive: !user.isActive });
                  }
                }}
                className="btn-ghost !px-2.5 !py-1 !text-xs"
                disabled={pending}
              >
                {user.isActive ? "Deactivate" : "Activate"}
              </button>
            )}
          </div>
          <CopyRegLink userId={user.id} userName={user.name} active={user.isActive} disabled={pending} />
          <ResetPassword userId={user.id} disabled={pending} />
          {error && <p className="text-xs text-red-600">{error}</p>}
        </div>
      </td>
    </tr>
  );
}

function CopyRegLink({ userId, userName, active, disabled }: { userId: string; userName: string; active: boolean; disabled: boolean }) {
  const [copied, setCopied] = useState(false);
  if (!active) return null;
  return (
    <button
      disabled={disabled}
      onClick={async () => {
        const url = `${window.location.origin}/register?ref=${userId}`;
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          prompt(`Registration link for ${userName}:`, url);
        }
      }}
      className="btn-ghost !px-2.5 !py-1 !text-xs"
      title={`Shareable self-registration link credited to ${userName}`}
    >
      {copied ? "Link copied!" : "Copy reg. link"}
    </button>
  );
}

function ResetPassword({ userId, disabled }: { userId: string; disabled: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex items-center gap-1">
      <button
        disabled={disabled || pending}
        onClick={() => {
          const pw = prompt("Enter new temporary password (min 8 chars):");
          if (!pw) return;
          startTransition(async () => {
            const res = await updateUser(userId, { password: pw });
            if (!res.ok) setError(res.error ?? "Failed");
            else alert("Password updated.");
            router.refresh();
          });
        }}
        className="btn-ghost !px-2.5 !py-1 !text-xs"
      >
        Reset password
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
