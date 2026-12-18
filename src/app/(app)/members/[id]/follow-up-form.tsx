"use client";

import { useState } from "react";
import { createFollowUp } from "@/lib/actions/followups";
import { useRouter } from "next/navigation";

export function FollowUpForm({
  memberId,
  officers,
}: {
  memberId: string;
  officers: { id: string; name: string; role: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const res = await createFollowUp({
      memberId,
      type: String(fd.get("type")),
      notes: String(fd.get("notes") ?? ""),
      assignedToId: String(fd.get("assignedToId") ?? ""),
    });
    setPending(false);
    if (res.ok) {
      setOpen(false);
      router.refresh();
    } else setError(res.error ?? "Failed");
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn-primary !py-1.5 text-sm">+ New Follow-up</button>
    );
  }

  return (
    <form onSubmit={onSubmit} className="absolute right-4 top-12 z-10 w-80 card p-4 shadow-lg space-y-3 text-left">
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div>
        <label className="label">Type</label>
        <select name="type" className="input" defaultValue="INCOMPLETE_RECORD">
          <option value="INCOMPLETE_RECORD">Incomplete record</option>
          <option value="CORRECTION">Correction</option>
          <option value="VERIFICATION">Verification</option>
          <option value="DELETION">Deletion request</option>
        </select>
      </div>
      <div>
        <label className="label">Assign to</label>
        <select name="assignedToId" className="input" defaultValue="">
          <option value="">Unassigned</option>
          {officers.map((o) => <option key={o.id} value={o.id}>{o.name} ({o.role.replace(/_/g, " ")})</option>)}
        </select>
      </div>
      <div>
        <label className="label">Notes</label>
        <textarea name="notes" rows={2} className="input" />
      </div>
      <div className="flex gap-2 justify-end">
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost text-sm">Cancel</button>
        <button type="submit" disabled={pending} className="btn-primary text-sm">{pending ? "Saving…" : "Create"}</button>
      </div>
    </form>
  );
}
