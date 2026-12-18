"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateFollowUp } from "@/lib/actions/followups";
import { StatusBadge } from "@/components/status-badge";

export function FollowUpRow({
  followUp: f,
  officers,
}: {
  followUp: {
    id: string;
    type: string;
    status: string;
    notes: string | null;
    createdAt: Date;
    member: { id: string; fullName: string; phone: string; county: string; deletedAt: Date | null };
    assignedTo: { id: string; name: string } | null;
  };
  officers: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function act(patch: Parameters<typeof updateFollowUp>[1]) {
    setError(null);
    startTransition(async () => {
      const res = await updateFollowUp(f.id, patch);
      if (!res.ok) setError(res.error ?? "Failed");
      router.refresh();
    });
  }

  return (
    <tr className="hover:bg-slate-50">
      <td className="td">
        <Link href={`/members/${f.member.id}`} className="font-medium text-emerald-800 hover:underline">
          {f.member.fullName}
        </Link>
        <div className="text-xs text-slate-400">{f.member.phone} · {f.member.county}</div>
      </td>
      <td className="td text-xs">{f.type.replace(/_/g, " ")}</td>
      <td className="td"><StatusBadge status={f.status} /></td>
      <td className="td">
        <select
          className="input !py-1 !px-2 !text-xs !w-auto"
          value={f.assignedTo?.id ?? ""}
          disabled={pending}
          onChange={(e) => act({ assignedToId: e.target.value || null, status: f.status === "OPEN" ? "IN_PROGRESS" : undefined })}
        >
          <option value="">Unassigned</option>
          {officers.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
      </td>
      <td className="td text-xs max-w-[220px] truncate" title={f.notes ?? ""}>{f.notes ?? "—"}</td>
      <td className="td text-xs">{f.createdAt.toLocaleDateString()}</td>
      <td className="td">
        <div className="flex gap-1">
          {f.status !== "RESOLVED" ? (
            <button disabled={pending} onClick={() => act({ status: "RESOLVED" })} className="btn-secondary !px-2.5 !py-1 !text-xs">Resolve</button>
          ) : (
            <button disabled={pending} onClick={() => act({ status: "OPEN" })} className="btn-ghost !px-2.5 !py-1 !text-xs">Reopen</button>
          )}
          {f.status === "OPEN" && (
            <button disabled={pending} onClick={() => act({ status: "IN_PROGRESS" })} className="btn-ghost !px-2.5 !py-1 !text-xs">Start</button>
          )}
        </div>
        {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
      </td>
    </tr>
  );
}
