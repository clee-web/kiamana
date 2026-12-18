"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, ReactNode } from "react";
import { logoutAction } from "@/lib/actions/auth";
import type { Permission } from "@/lib/permissions";
import { permissionsFor } from "@/lib/permissions";
import type { Role } from "@prisma/client";

const NAV: { href: string; label: string; icon: string; permission?: Permission }[] = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/members", label: "Members", icon: "users", permission: "members.view" },
  { href: "/follow-ups", label: "Follow-ups", icon: "clipboard", permission: "followups.view" },
  { href: "/team", label: "Team", icon: "team", permission: "team.manage" },
  { href: "/reports", label: "Reports", icon: "chart", permission: "reports.view" },
  { href: "/import-export", label: "Import / Export", icon: "transfer", permission: "import.manage" },
  { href: "/audit", label: "Audit Log", icon: "audit", permission: "audit.view" },
  { href: "/settings", label: "Settings", icon: "settings", permission: "settings.manage" },
  { href: "/account", label: "My Account", icon: "account" },
];

function Icon({ name, className = "h-5 w-5" }: { name: string; className?: string }) {
  const paths: Record<string, ReactNode> = {
    dashboard: <><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></>,
    clipboard: <><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/></>,
    team: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></>,
    chart: <><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></>,
    transfer: <><path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/></>,
    audit: <><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></>,
    account: <><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></>,
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {paths[name]}
    </svg>
  );
}

const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: "Super Administrator",
  ADMIN: "Administrator",
  TEAM_MANAGER: "Team Manager",
  REGISTRATION_OFFICER: "Registration Officer",
};

export function AppShell({
  user,
  orgName,
  logoUrl,
  children,
}: {
  user: { name: string; email: string; role: Role };
  orgName: string;
  logoUrl: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const perms = new Set(permissionsFor(user.role));
  const items = NAV.filter((n) => !n.permission || perms.has(n.permission));

  const sidebar = (
    <div className="flex flex-col h-full bg-ink-900 text-slate-300">
      <div className="flex items-center gap-3 px-4 h-16 border-b border-white/10">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt="" className="h-9 w-9 rounded-lg object-cover" />
        ) : (
          <div className="h-9 w-9 rounded-full border-2 border-emerald-400/50 bg-emerald-600/30 flex items-center justify-center text-emerald-300 font-bold text-sm">ZW</div>
        )}
        {(!collapsed || mobileOpen) && (
          <div className="min-w-0">
            <p className="text-white font-semibold text-sm truncate">{orgName}</p>
            <p className="text-[11px] text-slate-400">Membership System</p>
          </div>
        )}
      </div>
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active ? "bg-emerald-600/20 text-emerald-300" : "hover:bg-white/5 hover:text-white"
              } ${collapsed && !mobileOpen ? "justify-center" : ""}`}
              title={item.label}
            >
              <Icon name={item.icon} />
              {(!collapsed || mobileOpen) && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3">
        {(!collapsed || mobileOpen) && (
          <div className="mb-2 px-2">
            <p className="text-sm text-white font-medium truncate">{user.name}</p>
            <p className="text-[11px] text-slate-400">{ROLE_LABEL[user.role] ?? user.role}</p>
          </div>
        )}
        <form action={logoutAction}>
          <button
            type="submit"
            className={`flex items-center gap-3 w-full rounded-lg px-3 py-2 text-sm text-slate-400 hover:bg-white/5 hover:text-white ${collapsed && !mobileOpen ? "justify-center" : ""}`}
          >
            <Icon name="logout" className="h-4 w-4" />
            {(!collapsed || mobileOpen) && <span>Sign out</span>}
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex">
      {/* Desktop sidebar */}
      <aside className={`hidden md:block shrink-0 transition-all ${collapsed ? "w-[68px]" : "w-60"}`}>
        {sidebar}
      </aside>
      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64">{sidebar}</aside>
        </div>
      )}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="md:hidden flex items-center gap-3 h-14 px-4 bg-white border-b border-slate-200">
          <button onClick={() => setMobileOpen(true)} className="p-2 rounded-lg hover:bg-slate-100" aria-label="Open menu">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
          </button>
          <span className="font-semibold text-slate-900 truncate">{orgName}</span>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">{children}</main>
      </div>
      {/* collapse toggle (desktop, subtle) */}
      <button
        onClick={() => setCollapsed((c) => !c)}
        className="hidden md:flex fixed left-0 top-1/2 -translate-y-1/2 z-30 h-10 w-5 items-center justify-center rounded-r-md bg-ink-900 text-slate-400 hover:text-white text-xs"
        style={{ left: collapsed ? 68 : 240 }}
        aria-label="Toggle sidebar"
      >
        {collapsed ? "›" : "‹"}
      </button>
    </div>
  );
}
