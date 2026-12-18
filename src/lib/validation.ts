import { z } from "zod";

const kenyaPhone = z
  .string()
  .trim()
  .regex(/^(\+?254|0)?[17]\d{8}$/, "Enter a valid Kenyan phone number (e.g. 0712345678 or +254712345678)");

export const memberInputSchema = z.object({
  fullName: z.string().trim().min(3, "Full name is required").max(120),
  phone: kenyaPhone,
  idNumber: z
    .string()
    .trim()
    .regex(/^\d{7,8}$/, "National ID must be 7-8 digits")
    .optional()
    .or(z.literal("")),
  county: z.string().trim().min(2, "County is required").max(60),
  constituency: z.string().trim().min(2, "Constituency is required").max(80),
  ward: z.string().trim().min(2, "Ward is required").max(80),
  pollingStation: z.string().trim().max(120).optional().or(z.literal("")),
  status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
  consentGiven: z.literal(true, { error: "Consent is required to register" }),
});

export type MemberInput = z.infer<typeof memberInputSchema>;

export const memberUpdateSchema = memberInputSchema.partial().extend({
  recordStatus: z
    .enum(["COMPLETE", "INCOMPLETE", "PENDING_VERIFICATION", "CORRECTION_REQUESTED", "DELETION_REQUESTED"])
    .optional(),
});

export const userInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "TEAM_MANAGER", "REGISTRATION_OFFICER"]),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1, "Password is required"),
});

export const followUpSchema = z.object({
  memberId: z.string().min(1),
  type: z.enum(["INCOMPLETE_RECORD", "CORRECTION", "VERIFICATION", "DELETION"]),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
  assignedToId: z.string().optional().or(z.literal("")),
});

export const settingsSchema = z.object({
  orgName: z.string().trim().min(2).max(160),
  orgMotto: z.string().trim().max(200).optional().or(z.literal("")),
  logoUrl: z.string().trim().url().optional().or(z.literal("")),
  registrationTarget: z.coerce.number().int().min(0).max(100000000),
  idNumberRequired: z.boolean(),
  consentText: z.string().trim().min(10).max(4000),
  dataRetentionDays: z.coerce.number().int().min(30).max(36500),
  publicRegistrationEnabled: z.boolean(),
});
