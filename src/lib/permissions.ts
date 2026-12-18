import type { Role } from "@prisma/client";

export type Permission =
  | "dashboard.view"
  | "members.view"
  | "members.create"
  | "members.edit"
  | "members.delete"
  | "members.export"
  | "followups.view"
  | "followups.manage"
  | "team.manage"
  | "reports.view"
  | "import.manage"
  | "settings.manage"
  | "audit.view";

const ALL: Permission[] = [
  "dashboard.view",
  "members.view",
  "members.create",
  "members.edit",
  "members.delete",
  "members.export",
  "followups.view",
  "followups.manage",
  "team.manage",
  "reports.view",
  "import.manage",
  "settings.manage",
  "audit.view",
];

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  SUPER_ADMIN: ALL,
  ADMIN: ALL.filter((p) => p !== "team.manage" && p !== "settings.manage"),
  TEAM_MANAGER: ["dashboard.view", "team.manage", "audit.view"],
  REGISTRATION_OFFICER: [
    "dashboard.view",
    "members.view",
    "members.create",
    "members.edit",
    "followups.view",
    "followups.manage",
  ],
};

export function permissionsFor(role: Role): Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return permissionsFor(role).includes(permission);
}
