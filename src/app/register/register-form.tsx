"use client";

import { useState, useTransition } from "react";
import { createMember } from "@/lib/actions/members";
import type { Settings } from "@/lib/settings";
import { POLLING_STATIONS, WARD_CONSTITUENCY, WARD_COUNTY, WARD_NAME, WARD_CODE } from "@/lib/geo";

export function RegisterForm({ settings, referrerId, referrerName }: { settings: Settings; referrerId?: string | null; referrerName?: string | null }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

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
      status: "ACTIVE" as const,
      consentGiven: true as const,
    };
    startTransition(async () => {
      const res = await createMember(input, "PUBLIC", referrerId ?? null);
      if (res.ok) setSuccess(true);
      else setError(res.error ?? "Registration failed");
    });
  }

  if (success) {
    return (
      <div className="card p-8 text-center">
        <div className="mx-auto h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 text-2xl mb-4">✓</div>
        <h2 className="text-xl font-bold text-slate-900">Registration Received</h2>
        <p className="text-slate-600 mt-2 text-sm">
          Your membership registration has been submitted successfully. A confirmation will be
          sent once your record has been verified by our team.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card p-6 sm:p-8 space-y-5">
      <h2 className="text-lg font-semibold text-slate-900">Member Details</h2>
      {referrerName && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-800">
          You were referred by <strong>{referrerName}</strong>. Your registration will be credited to their account.
        </div>
      )}
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="fullName">Full name *</label>
          <input id="fullName" name="fullName" required minLength={3} className="input" placeholder="e.g. Jane Wanjiku Mwangi" />
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone number *</label>
          <input id="phone" name="phone" required type="tel" className="input" placeholder="0712 345 678" />
        </div>
        <div>
          <label className="label" htmlFor="idNumber">
            National ID number {settings.idNumberRequired ? "*" : "(optional)"}
          </label>
          <input
            id="idNumber"
            name="idNumber"
            inputMode="numeric"
            pattern="\d{7,8}"
            required={settings.idNumberRequired}
            className="input"
            placeholder="8-digit ID"
          />
          <p className="text-xs text-slate-500 mt-1">Collected only where legally necessary.</p>
        </div>
        <div className="sm:col-span-2 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3">
          <p className="text-sm font-medium text-emerald-900">
            {WARD_NAME} Ward · {WARD_CONSTITUENCY} Constituency · {WARD_COUNTY} County
            <span className="ml-2 text-xs font-normal text-emerald-700">Ward Code: {WARD_CODE}</span>
          </p>
          <p className="text-xs text-emerald-700 mt-0.5">Registration is restricted to {WARD_NAME} Ward.</p>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="pollingStation">Polling Station / Registration Centre *</label>
          <select id="pollingStation" name="pollingStation" required className="input" defaultValue="">
            <option value="" disabled>Select your polling station</option>
            {POLLING_STATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <p className="text-xs text-slate-500 mt-1">{POLLING_STATIONS.length} IEBC polling stations serve {WARD_NAME} Ward.</p>
        </div>
      </div>

      <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
        <label className="flex items-start gap-3 cursor-pointer">
          <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600" />
          <span className="text-sm text-slate-700">{settings.consentText}</span>
        </label>
      </div>

      <button type="submit" disabled={pending} className="btn-primary w-full sm:w-auto">
        {pending ? "Submitting…" : "Submit Registration"}
      </button>
    </form>
  );
}
