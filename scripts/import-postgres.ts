/**
 * Imports prisma/migration-data.json (exported from SQLite) into Postgres.
 * Run AFTER: npx prisma db push  &&  npx prisma generate
 *   npx tsx scripts/import-postgres.ts
 *
 * Remaps user foreign keys by email so rows stay consistent even when
 * staff accounts were seeded separately (different IDs).
 */
import { PrismaClient } from "@prisma/client";
import { readFileSync } from "fs";

const prisma = new PrismaClient();

type Row = Record<string, unknown> & { id?: string };

async function main() {
  const data = JSON.parse(readFileSync("prisma/migration-data.json", "utf8")) as {
    users: Row[]; sessions: Row[]; members: Row[]; followUps: Row[]; auditLogs: Row[]; settings: Row[];
  };

  // sqlite user id -> email -> postgres user id
  const sqliteIdToEmail = new Map(data.users.map((u) => [u.id as string, u.email as string]));

  const users = data.users.map((u) => ({ ...u }));
  await prisma.user.createMany({ data: users as never, skipDuplicates: true });
  console.log(`users: ${users.length}`);

  const pgUsers = await prisma.user.findMany({ select: { id: true, email: true } });
  const emailToPgId = new Map(pgUsers.map((u) => [u.email, u.id]));
  const remapUserId = (oldId: unknown) => {
    if (typeof oldId !== "string" || !oldId) return oldId ?? null;
    const email = sqliteIdToEmail.get(oldId);
    return (email && emailToPgId.get(email)) || null;
  };

  const members = data.members.map((m) => ({
    ...m,
    registeredById: remapUserId(m.registeredById),
  }));
  await prisma.member.createMany({ data: members as never, skipDuplicates: true });
  console.log(`members: ${members.length}`);

  const followUps = data.followUps.map((f) => ({
    ...f,
    assignedToId: remapUserId(f.assignedToId),
  }));
  await prisma.followUp.createMany({ data: followUps as never, skipDuplicates: true });
  console.log(`followUps: ${followUps.length}`);

  const auditLogs = data.auditLogs.map((a) => ({
    ...a,
    userId: remapUserId(a.userId),
  }));
  await prisma.auditLog.createMany({ data: auditLogs as never, skipDuplicates: true });
  console.log(`auditLogs: ${auditLogs.length}`);

  const sessions = data.sessions.map((s) => ({
    ...s,
    userId: remapUserId(s.userId),
  }));
  await prisma.session.createMany({ data: sessions as never, skipDuplicates: true });
  console.log(`sessions: ${sessions.length}`);

  const settings = data.settings.map((s) => ({ ...s }));
  await prisma.setting.createMany({ data: settings as never, skipDuplicates: true });
  console.log(`settings: ${settings.length}`);
}

main().finally(() => prisma.$disconnect());
