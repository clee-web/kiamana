import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { ZiporahEntry } from "@/ziporah";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [user, settings] = await Promise.all([getCurrentUser(), getSettings()]);
  return <ZiporahEntry target={user ? "/dashboard" : "/register"} logoUrl={settings.logoUrl || undefined} />;
}
