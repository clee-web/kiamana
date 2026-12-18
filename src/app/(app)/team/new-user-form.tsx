"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createUser } from "@/lib/actions/team";

export function NewUserForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await createUser({
        name: String(fd.get("name") ?? ""),
        email: String(fd.get("email") ?? ""),
        password: String(fd.get("password") ?? ""),
        role: String(fd.get("role") ?? "REGISTRATION_OFFICER"),
      });
      if (res.ok) {
        setOpen(false);
        (e.target as HTMLFormElement).reset();
        router.refresh();
      } else setError(res.error ?? "Failed");
    });
  }

  if (!open) {
    return <button onClick={() => setOpen(true)} className="btn-primary w-full">+ Create Staff Account</button>;
  }

  return (
    <form onSubmit={onSubmit} className="card p-5 space-y-3">
      <h3 className="font-semibold text-slate-900">New Staff Account</h3>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div>
        <label className="label">Full name</label>
        <input name="name" required className="input" />
      </div>
      <div>
        <label className="label">Email</label>
        <input name="email" type="email" required className="input" />
      </div>
      <div>
        <label className="label">Temporary password</label>
        <input name="password" type="password" required minLength={8} className="input" placeholder="Min 8 characters" />
      </div>
      <div>
        <label className="label">Role</label>
        <select name="role" className="input" defaultValue="REGISTRATION_OFFICER">
          <option value="REGISTRATION_OFFICER">Registration Officer</option>
          <option value="TEAM_MANAGER">Team Manager</option>
          <option value="ADMIN">Administrator</option>
          <option value="SUPER_ADMIN">Super Administrator</option>
        </select>
      </div>
      <div className="flex gap-2 justify-end">
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost text-sm">Cancel</button>
        <button type="submit" disabled={pending} className="btn-primary text-sm">{pending ? "Creating…" : "Create"}</button>
      </div>
    </form>
  );
}
