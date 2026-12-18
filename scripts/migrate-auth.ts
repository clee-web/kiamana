/**
 * Creates Supabase Auth accounts for existing staff profiles and links them
 * via User.authUserId. All migrated accounts get the temporary password
 * "ChangeMe123!" — staff must reset on first login.
 *   npx tsx scripts/migrate-auth.ts
 */
import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const prisma = new PrismaClient();
const TEMP_PASSWORD = "ChangeMe123!";

async function main() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!key || !url) throw new Error("Missing Supabase env vars");
  const admin = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const users = await prisma.user.findMany({ where: { authUserId: null } });
  console.log(`${users.length} profiles need auth accounts`);

  for (const u of users) {
    const { data, error } = await admin.auth.admin.createUser({
      email: u.email,
      password: TEMP_PASSWORD,
      email_confirm: true,
      user_metadata: { name: u.name },
    });
    if (error) {
      // Maybe auth user already exists — look it up by email
      const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
      const existing = list?.users.find((x) => x.email?.toLowerCase() === u.email.toLowerCase());
      if (existing) {
        await prisma.user.update({ where: { id: u.id }, data: { authUserId: existing.id } });
        console.log(`linked existing auth user: ${u.email}`);
        continue;
      }
      console.error(`FAILED ${u.email}: ${error.message}`);
      continue;
    }
    await prisma.user.update({ where: { id: u.id }, data: { authUserId: data.user.id } });
    console.log(`created auth user: ${u.email}`);
  }
}

main().finally(() => prisma.$disconnect());
