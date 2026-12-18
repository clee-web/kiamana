import { prisma } from "./db";

export const DEFAULT_SETTINGS = {
  orgName: "Office of Zipporah Wairimu Kamau, MCA — Kiamaina Ward",
  orgMotto: "",
  logoUrl: "",
  registrationTarget: 10000,
  idNumberRequired: false,
  consentText:
    "I consent to the collection and processing of my personal data for the purpose of membership registration and administration, in accordance with the Kenya Data Protection Act, 2019.",
  dataRetentionDays: 1825,
  publicRegistrationEnabled: true,
} as const;

export type Settings = typeof DEFAULT_SETTINGS;

export async function getSettings(): Promise<Settings> {
  const rows = await prisma.setting.findMany();
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    try {
      out[row.key] = JSON.parse(row.value);
    } catch {
      out[row.key] = row.value;
    }
  }
  return out as Settings;
}

export async function setSetting(key: string, value: unknown) {
  await prisma.setting.upsert({
    where: { key },
    update: { value: JSON.stringify(value) },
    create: { key, value: JSON.stringify(value) },
  });
}
