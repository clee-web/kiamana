import { ReactNode } from "react";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { AppShell } from "./app-shell";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const settings = await getSettings();
  return (
    <AppShell user={{ name: user.name, email: user.email, role: user.role }} orgName={settings.orgName} logoUrl={settings.logoUrl}>
      {children}
    </AppShell>
  );
}
