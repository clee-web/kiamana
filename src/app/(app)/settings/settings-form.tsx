"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveSettings } from "@/lib/actions/settings";
import type { Settings } from "@/lib/settings";

export function SettingsForm({ settings }: { settings: Settings }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    const fd = new FormData(e.currentTarget);
    const input = {
      orgName: String(fd.get("orgName") ?? ""),
      orgMotto: String(fd.get("orgMotto") ?? ""),
      logoUrl: String(fd.get("logoUrl") ?? ""),
      registrationTarget: Number(fd.get("registrationTarget") ?? 0),
      idNumberRequired: fd.get("idNumberRequired") === "on",
      consentText: String(fd.get("consentText") ?? ""),
      dataRetentionDays: Number(fd.get("dataRetentionDays") ?? 1825),
      publicRegistrationEnabled: fd.get("publicRegistrationEnabled") === "on",
    };
    startTransition(async () => {
      const res = await saveSettings(input);
      if (res.ok) {
        setSaved(true);
        router.refresh();
      } else setError(res.error ?? "Failed to save");
    });
  }

  return (
    <form onSubmit={onSubmit} className="card p-6 space-y-6">
      {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
      {saved && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-700">Settings saved.</div>}

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-slate-900">Organization</legend>
        <div>
          <label className="label">Organization name</label>
          <input name="orgName" required defaultValue={settings.orgName} className="input" />
        </div>
        <div>
          <label className="label">Motto / tagline</label>
          <input name="orgMotto" defaultValue={settings.orgMotto} className="input" />
        </div>
        <div>
          <label className="label">Logo URL</label>
          <input name="logoUrl" type="url" defaultValue={settings.logoUrl} className="input" placeholder="https://…" />
        </div>
      </fieldset>

      <fieldset className="space-y-4 border-t border-slate-200 pt-5">
        <legend className="text-sm font-semibold text-slate-900">Registration</legend>
        <div>
          <label className="label">Membership target</label>
          <input name="registrationTarget" type="number" min={0} defaultValue={settings.registrationTarget} className="input" />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" name="publicRegistrationEnabled" defaultChecked={settings.publicRegistrationEnabled} className="h-4 w-4 rounded border-slate-300 text-emerald-700" />
          Enable public online registration
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" name="idNumberRequired" defaultChecked={settings.idNumberRequired} className="h-4 w-4 rounded border-slate-300 text-emerald-700" />
          Require national ID number (only enable with a documented lawful basis)
        </label>
      </fieldset>

      <fieldset className="space-y-4 border-t border-slate-200 pt-5">
        <legend className="text-sm font-semibold text-slate-900">Data Protection</legend>
        <div>
          <label className="label">Consent text shown at registration</label>
          <textarea name="consentText" rows={3} required defaultValue={settings.consentText} className="input" />
        </div>
        <div>
          <label className="label">Data retention period (days)</label>
          <input name="dataRetentionDays" type="number" min={30} max={36500} defaultValue={settings.dataRetentionDays} className="input" />
          <p className="text-xs text-slate-500 mt-1">Deleted records are anonymized; this controls how long identifiable data is retained.</p>
        </div>
      </fieldset>

      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Saving…" : "Save Settings"}
      </button>
    </form>
  );
}
