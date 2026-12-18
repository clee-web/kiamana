"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createMember, updateMember, type MemberResult } from "@/lib/actions/members";
import { POLLING_STATIONS, WARD_CONSTITUENCY, WARD_COUNTY, WARD_NAME } from "@/lib/geo";

type MemberData = {
  id?: string;
  fullName: string;
  phone: string;
  idNumber?: string | null;
  county: string;
  constituency: string;
  ward: string;
  pollingStation?: string | null;
  status: string;
  recordStatus?: string;
};

export function MemberForm({ mode, member }: { mode: "create" | "edit"; member?: MemberData }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const input = {
      fullName: String(fd.get("fullName") ?? ""),
      phone: String(fd.get("phone") ?? ""),
      idNumber: String(fd.get("idNumber") ?? ""),
      county: WARD_COUNTY,
      constituency: WARD_CONSTITUENCY,
      ward: WARD_NAME,
      pollingStation: String(fd.get("pollingStation") ?? ""),
      status: String(fd.get("status") ?? "ACTIVE") as "ACTIVE" | "INACTIVE",
      recordStatus: fd.get("recordStatus") ? String(fd.get("recordStatus")) : undefined,
      consentGiven: true,
    };
    startTransition(async () => {
      const res: MemberResult =
        mode === "create"
          ? await createMember(input as never, "ADMIN")
          : await updateMember(member!.id!, input as never);
      if (res.ok) {
        router.push(mode === "create" && res.memberId ? `/members/${res.memberId}` : `/members/${member!.id}`);
        router.refresh();
      } else {
        setError(res.error ?? "Save failed");
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="card p-6 space-y-5">
      {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="fullName">Full name *</label>
          <input id="fullName" name="fullName" required defaultValue={member?.fullName} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone number *</label>
          <input id="phone" name="phone" required type="tel" defaultValue={member?.phone} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="idNumber">National ID number</label>
          <input id="idNumber" name="idNumber" inputMode="numeric" pattern="\d{7,8}" defaultValue={member?.idNumber ?? ""} className="input" />
        </div>
        <div className="sm:col-span-2 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3">
          <p className="text-sm font-medium text-emerald-900">
            {WARD_NAME} Ward · {WARD_CONSTITUENCY} Constituency · {WARD_COUNTY} County
          </p>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="pollingStation">Polling Station / Registration Centre *</label>
          <select id="pollingStation" name="pollingStation" required defaultValue={member?.pollingStation ?? ""} className="input">
            <option value="" disabled>Select polling station</option>
            {POLLING_STATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="status">Membership status</label>
          <select id="status" name="status" defaultValue={member?.status ?? "ACTIVE"} className="input">
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
        {mode === "edit" && (
          <div>
            <label className="label" htmlFor="recordStatus">Record status</label>
            <select id="recordStatus" name="recordStatus" defaultValue={member?.recordStatus ?? "COMPLETE"} className="input">
              {["COMPLETE", "INCOMPLETE", "PENDING_VERIFICATION", "CORRECTION_REQUESTED", "DELETION_REQUESTED"].map((s) => (
                <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
              ))}
            </select>
          </div>
        )}
      </div>
      <div className="flex gap-3">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Saving…" : mode === "create" ? "Create Member" : "Save Changes"}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-secondary">Cancel</button>
      </div>
    </form>
  );
}
