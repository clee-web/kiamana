import { PrismaClient, Role, RecordStatus, MemberStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { POLLING_STATIONS, WARD_CONSTITUENCY, WARD_COUNTY, WARD_NAME } from "../src/lib/geo";

const prisma = new PrismaClient();

const FIRST = ["James", "Mary", "John", "Grace", "Peter", "Susan", "Daniel", "Agnes", "Samuel", "Esther", "David", "Jane", "Michael", "Lucy", "Paul", "Rose", "George", "Alice", "Henry", "Beatrice", "Joseph", "Sarah", "Charles", "Martha", "Francis", "Helena", "Isaac", "Naomi", "Elijah", "Ruth"];
const LAST = ["Mwangi", "Wanjiku", "Kiptoo", "Cheruiyot", "Njoroge", "Achieng", "Omondi", "Mutua", "Kamau", "Njeri", "Kariuki", "Wambui", "Otieno", "Nyambura", "Karanja", "Chebet", "Odhiambo", "Muthoni", "Barasa", "Atieno"];

async function main() {
  const passwordHash = await bcrypt.hash("ChangeMe123!", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@party.local" },
    update: {},
    create: {
      email: "admin@party.local",
      passwordHash,
      name: "System Administrator",
      role: Role.SUPER_ADMIN,
    },
  });

  const officer = await prisma.user.upsert({
    where: { email: "officer@party.local" },
    update: {},
    create: {
      email: "officer@party.local",
      passwordHash,
      name: "Demo Registration Officer",
      role: Role.REGISTRATION_OFFICER,
    },
  });

  const manager = await prisma.user.upsert({
    where: { email: "manager@party.local" },
    update: {},
    create: {
      email: "manager@party.local",
      passwordHash,
      name: "Demo Team Manager",
      role: Role.TEAM_MANAGER,
    },
  });
  void manager;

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
        registeredById: idx % 3 === 0 ? officer.id : admin.id,
      };
    })
  );
  await prisma.member.createMany({ data });
  console.log(`Seeded ${data.length} demo members across ${POLLING_STATIONS.length} polling stations`);

  console.log("Seed complete. Logins: admin@party.local / officer@party.local / manager@party.local — password: ChangeMe123!");
}

main().finally(() => prisma.$disconnect());
