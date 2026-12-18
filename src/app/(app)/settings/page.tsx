import { requirePermission } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { SettingsForm } from "./settings-form";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await requirePermission("settings.manage");
  const settings = await getSettings();
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900 mb-1">System Settings</h1>
      <p className="text-sm text-slate-500 mb-6">Organization details, registration configuration and data protection.</p>
      <SettingsForm settings={settings} />
    </div>
  );
}
