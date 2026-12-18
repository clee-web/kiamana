/**
 * Wipes all application data and staff accounts, then creates a fresh
 * Super Admin via Supabase Auth.
 *
 *   ADMIN_EMAIL=info@zipporah.co.ke ADMIN_PASSWORD=secret npx tsx scripts/reset-data.ts
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env.
 */
import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const prisma = new PrismaClient();
const email = (process.env.ADMIN_EMAIL ?? "").toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? "";
const name = process.env.ADMIN_NAME ?? "System Administrator";

async function main() {
  if (!email || password.length < 8) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars)");
  }
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!key || !url) throw new Error("Missing Supabase env vars");
  const admin = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Delete Supabase Auth users (all of them — staff auth accounts)
  const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
  for (const u of list?.users ?? []) {
    const { error } = await admin.auth.admin.deleteUser(u.id);
    if (error) console.error(`auth delete failed ${u.email}: ${error.message}`);
  }
  console.log(`deleted ${list?.users.length ?? 0} Supabase auth users`);

  // 2. Delete app data + profiles (order matters for FK constraints)
  const [members, followUps, auditLogs, sessions, users] = await Promise.all([
    prisma.member.deleteMany({}),
    prisma.followUp.deleteMany({}),
    prisma.auditLog.deleteMany({}),
    prisma.session.deleteMany({}),
    prisma.user.deleteMany({}),
  ]);
  console.log(
    `deleted ${members.count} members, ${followUps.count} follow-ups, ` +
      `${auditLogs.count} audit logs, ${sessions.count} sessions, ${users.count} users`
  );

  // 3. Create fresh Super Admin (auth account + profile)
  const { data: authData, error: authError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  });
  if (authError || !authData.user) {
    throw new Error(`auth user creation failed: ${authError?.message}`);
  }
  await prisma.user.create({
    data: {
      authUserId: authData.user.id,
      email,
      name,
      role: "SUPER_ADMIN",
      passwordHash: null,
    },
  });
  console.log(`created Super Admin: ${email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
