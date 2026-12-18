import { LoginForm } from "./login-form";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const settings = await getSettings();
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          {settings.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.logoUrl} alt="Logo" className="h-20 w-20 rounded-full object-cover border-4 border-emerald-400/50 mb-4 mx-auto" />
          ) : (
            <div className="inline-flex h-16 w-16 items-center justify-center rounded-full border-4 border-emerald-400/50 bg-emerald-500/10 text-emerald-300 text-2xl font-bold mb-4">
              ZW
            </div>
          )}
          <h1 className="text-2xl font-bold text-white">{settings.orgName}</h1>
          <p className="text-emerald-200/70 text-sm mt-1">Kiamaina Ward · Bahati Constituency · Nakuru County</p>
          <p className="text-emerald-200/50 text-xs mt-0.5">Ward Code 0867 · 21 Registration Centres</p>
        </div>
        <div className="card p-8">
          <h2 className="text-lg font-semibold text-slate-900 mb-6">Sign in to your account</h2>
          <LoginForm />
        </div>
        <p className="text-center text-emerald-200/60 text-xs mt-6">
          Authorized personnel only. All access is logged.
        </p>
      </div>
    </div>
  );
}
