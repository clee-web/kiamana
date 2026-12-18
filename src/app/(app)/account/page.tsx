import { requireUser } from "@/lib/auth";
import { ChangePasswordForm } from "./change-password-form";

export const dynamic = "force-dynamic";

const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: "Super Administrator",
  ADMIN: "Administrator",
  TEAM_MANAGER: "Team Manager",
  REGISTRATION_OFFICER: "Registration Officer",
};

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Account</h1>
        <p className="text-sm text-slate-500 mt-1">Your profile and security settings</p>
      </div>

      <div className="card p-6">
        <h2 className="font-semibold text-slate-900 mb-4">Profile</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <div>
            <dt className="text-slate-500">Name</dt>
            <dd className="font-medium text-slate-900">{user.name}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Email</dt>
            <dd className="font-medium text-slate-900">{user.email}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Role</dt>
            <dd className="font-medium text-slate-900">{ROLE_LABEL[user.role] ?? user.role}</dd>
          </div>
        </dl>
      </div>

      <div className="card p-6">
        <h2 className="font-semibold text-slate-900 mb-1">Change password</h2>
        <p className="text-sm text-slate-500 mb-4">
          Use at least 8 characters. You&apos;ll stay signed in on this device.
        </p>
        <ChangePasswordForm />
      </div>
    </div>
  );
}
