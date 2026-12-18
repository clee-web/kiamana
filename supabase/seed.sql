-- Seed: first Super Administrator + default settings for Kiamaina Ward system
-- Run AFTER schema.sql in the Supabase SQL Editor.
-- Login: admin@party.local / ChangeMe123!  (change immediately after first login)

insert into "User" ("id", "email", "passwordHash", "name", "role", "isActive", "createdAt", "updatedAt")
values ('seed-admin-0001', 'admin@party.local', '$2b$12$QDriRkBaJkH6//l4jPX4o.fJ8yIsYSYFupn8X6H8Qg7nI/.VdGe4W', 'System Administrator', 'SUPER_ADMIN', true, now(), now())
on conflict ("email") do nothing;

insert into "User" ("id", "email", "passwordHash", "name", "role", "isActive", "createdAt", "updatedAt")
values ('seed-officer-0001', 'officer@party.local', '$2b$12$QDriRkBaJkH6//l4jPX4o.fJ8yIsYSYFupn8X6H8Qg7nI/.VdGe4W', 'Demo Registration Officer', 'REGISTRATION_OFFICER', true, now(), now())
on conflict ("email") do nothing;

insert into "Setting" ("key", "value", "updatedAt") values
  ('orgName', '"Office of Zipporah Wairimu Kamau, MCA — Kiamaina Ward"', now()),
  ('orgMotto', '""', now()),
  ('logoUrl', '"/zipporah.jpg"', now()),
  ('registrationTarget', '10000', now()),
  ('idNumberRequired', 'false', now()),
  ('consentText', '"I consent to the collection and processing of my personal data for the purpose of membership registration and administration, in accordance with the Kenya Data Protection Act, 2019."', now()),
  ('dataRetentionDays', '1825', now()),
  ('publicRegistrationEnabled', 'true', now())
on conflict ("key") do nothing;
