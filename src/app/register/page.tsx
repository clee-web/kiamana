import { RegisterForm } from "./register-form";
import { ZiporahGate } from "@/ziporah";
import { getSettings } from "@/lib/settings";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const sp = await searchParams;
  const settings = await getSettings();
  if (!settings.publicRegistrationEnabled) {
    redirect("/register/closed");
  }
  // Validate referrer is an active staff member
  let referrerName: string | null = null;
  if (sp.ref) {
    const referrer = await prisma.user.findFirst({
      where: { id: sp.ref, isActive: true },
      select: { name: true },
    });
    referrerName = referrer?.name ?? null;
  }
  return (
    <ZiporahGate logoUrl={settings.logoUrl || undefined}>
    <div className="min-h-screen bg-ink-50">
      <header className="bg-emerald-900 text-white">
        <div className="max-w-3xl mx-auto px-4 py-6 flex items-center gap-4">
          {settings.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.logoUrl} alt="Zipporah Wairimu Kamau" className="h-14 w-14 shrink-0 rounded-full object-cover border-2 border-emerald-300/60" />
          ) : (
            <div className="h-14 w-14 shrink-0 rounded-full border-2 border-emerald-300/60 bg-emerald-800/40 flex items-center justify-center text-emerald-200 font-bold">
              ZW
            </div>
          )}
          <div>
            <h1 className="text-xl font-bold">{settings.orgName}</h1>
            {settings.orgMotto && <p className="text-emerald-200 text-sm">{settings.orgMotto}</p>}
            <p className="text-emerald-100/80 text-sm mt-1">Kiamaina Ward Membership Registration · Ward Code 0867</p>
          </div>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-8">
        <RegisterForm settings={settings} referrerId={referrerName ? sp.ref! : null} referrerName={referrerName} />
      </main>
      <footer className="max-w-3xl mx-auto px-4 pb-8 text-xs text-slate-500">
        Your information is processed securely under the Kenya Data Protection Act, 2019.
      </footer>
    </div>
    </ZiporahGate>
  );
}
