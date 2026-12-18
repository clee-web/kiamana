/**
 * Exports all data from the local SQLite dev.db to prisma/migration-data.json
 * Run BEFORE switching schema.prisma to postgresql:
 *   npx tsx scripts/export-sqlite.ts
 */
import { PrismaClient } from "@prisma/client";
import { writeFileSync } from "fs";

const prisma = new PrismaClient({
  datasources: { db: { url: "file:C:/Users/DONAT/Desktop/party/prisma/dev.db" } },
});

async function main() {
  const [users, sessions, members, followUps, auditLogs, settings] = await Promise.all([
    prisma.user.findMany(),
    prisma.session.findMany(),
    prisma.member.findMany(),
    prisma.followUp.findMany(),
    prisma.auditLog.findMany(),
    prisma.setting.findMany(),
  ]);

  const data = {
    exportedAt: new Date().toISOString(),
    users,
    sessions,
    members,
    followUps,
    auditLogs,
    settings,
  };

  writeFileSync("prisma/migration-data.json", JSON.stringify(data, null, 2));
  console.log(
    `Exported: ${users.length} users, ${sessions.length} sessions, ${members.length} members, ${followUps.length} follow-ups, ${auditLogs.length} audit logs, ${settings.length} settings`
  );
}

main().finally(() => prisma.$disconnect());
