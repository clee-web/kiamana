import { PrismaClient, Role, RecordStatus, MemberStatus, User } from "@prisma/client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { POLLING_STATIONS, WARD_CONSTITUENCY, WARD_COUNTY, WARD_NAME } from "../src/lib/geo";

const prisma = new PrismaClient();

const FIRST = ["James", "Mary", "John", "Grace", "Peter", "Susan", "Daniel", "Agnes", "Samuel", "Esther", "David", "Jane", "Michael", "Lucy", "Paul", "Rose", "George", "Alice", "Henry", "Beatrice", "Joseph", "Sarah", "Charles", "Martha", "Francis", "Helena", "Isaac", "Naomi", "Elijah", "Ruth"];
const LAST = ["Mwangi", "Wanjiku", "Kiptoo", "Cheruiyot", "Njoroge", "Achieng", "Omondi", "Mutua", "Kamau", "Njeri", "Kariuki", "Wambui", "Otieno", "Nyambura", "Karanja", "Chebet", "Odhiambo", "Muthoni", "Barasa", "Atieno"];

const SEED_PASSWORD = "ChangeMe123!";

/** Ensures a Supabase Auth account exists and returns its auth user id. */
async function ensureAuthUser(
  admin: SupabaseClient,
  email: string,
  name: string
): Promise<string | null> {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: SEED_PASSWORD,
    email_confirm: true,
    user_metadata: { name },
  });
  if (!error && data.user) return data.user.id;
  const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
  return list?.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
}

async function upsertStaff(
  admin: SupabaseClient,
  email: string,
  name: string,
  role: Role
): Promise<User> {
  const existing = await prisma.user.findUnique({ where: { email } });
  const authUserId = await ensureAuthUser(admin, email, name);
  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: { authUserId: authUserId ?? existing.authUserId, name, role },
    });
  }
  return prisma.user.create({
    data: { email, authUserId, name, role, passwordHash: null },
  });
}

async function main() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!key || !url) throw new Error("SUPABASE_SERVICE_ROLE_KEY / NEXT_PUBLIC_SUPABASE_URL missing");
  const admin = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const adminUser = await upsertStaff(admin, "admin@party.local", "System Administrator", Role.SUPER_ADMIN);
  const officer = await upsertStaff(admin, "officer@party.local", "Demo Registration Officer", Role.REGISTRATION_OFFICER);
  await upsertStaff(admin, "manager@party.local", "Demo Team Manager", Role.TEAM_MANAGER);
  void adminUser;

  // Org settings for Kiamaina Ward
  await prisma.setting.upsert({
    where: { key: "orgName" },
    update: {},
    create: { key: "orgName", value: JSON.stringify("Office of Zipporah Wairimu Kamau, MCA — Kiamaina Ward") },
  });

  // Reset demo members so the ward dataset stays coherent
  await prisma.member.deleteMany({});

  const now = Date.now();
  const PER_STATION = 10;
  const data = POLLING_STATIONS.flatMap((station, si) =>
    Array.from({ length: PER_STATION }, (_, i) => {
      const idx = si * PER_STATION + i;
      const daysAgo = Math.floor(Math.random() * 120);
      const incomplete = idx % 12 === 0;
      const hours = idx % 14;
      return {
        fullName: `${FIRST[idx % FIRST.length]} ${LAST[(idx * 7) % LAST.length]} ${LAST[(idx * 3 + 1) % LAST.length]}`,
        phone: `07${String(20000000 + idx * 137913).slice(0, 8)}`,
        idNumber: idx % 4 === 0 ? null : String(20000000 + idx * 7919),
        county: WARD_COUNTY,
        constituency: WARD_CONSTITUENCY,
        ward: WARD_NAME,
        pollingStation: station,
        status: MemberStatus.ACTIVE,
        recordStatus: (incomplete ? RecordStatus.INCOMPLETE : RecordStatus.COMPLETE) as RecordStatus,
        consentGiven: true,
        consentAt: new Date(now - daysAgo * 86400000),
        consentText: "Seed data",
        source: idx % 9 === 0 ? "REFERRAL" : idx % 5 === 0 ? "ADMIN" : "SELF",
        registeredAt: new Date(now - daysAgo * 86400000 - hours * 3600000),
        registeredById: idx % 3 === 0 ? officer.id : adminUser.id,
      };
    })
  );
  await prisma.member.createMany({ data });
  console.log(`Seeded ${data.length} demo members across ${POLLING_STATIONS.length} polling stations`);

  console.log("Seed complete. Logins: admin@party.local / officer@party.local / manager@party.local — password: ChangeMe123!");
}

main().finally(() => prisma.$disconnect());
