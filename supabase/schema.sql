-- Kiamaina Ward Membership Management System — Supabase/Postgres schema
-- Paste this entire file into: Supabase Dashboard → SQL Editor → New query → Run
-- Then point DATABASE_URL at the project and run: npx prisma db push (or skip — tables already exist)

-- Enums
create type "Role" as enum ('SUPER_ADMIN', 'ADMIN', 'TEAM_MANAGER', 'REGISTRATION_OFFICER');
create type "MemberStatus" as enum ('ACTIVE', 'INACTIVE');
create type "RecordStatus" as enum ('COMPLETE', 'INCOMPLETE', 'PENDING_VERIFICATION', 'CORRECTION_REQUESTED', 'DELETION_REQUESTED');
create type "FollowUpType" as enum ('INCOMPLETE_RECORD', 'CORRECTION', 'VERIFICATION', 'DELETION');
create type "FollowUpStatus" as enum ('OPEN', 'IN_PROGRESS', 'RESOLVED');

-- Users (staff accounts)
create table "User" (
  "id" text primary key,
  "email" text unique not null,
  "passwordHash" text not null,
  "name" text not null,
  "role" "Role" not null,
  "isActive" boolean not null default true,
  "lastLoginAt" timestamp(3),
  "createdAt" timestamp(3) not null default now(),
  "updatedAt" timestamp(3) not null default now()
);

create table "Session" (
  "id" text primary key,
  "userId" text not null references "User"("id") on delete cascade,
  "tokenHash" text unique not null,
  "expiresAt" timestamp(3) not null,
  "createdAt" timestamp(3) not null default now(),
  "ip" text,
  "userAgent" text
);
create index "Session_tokenHash_idx" on "Session"("tokenHash");
create index "Session_userId_idx" on "Session"("userId");

-- Members
create table "Member" (
  "id" text primary key,
  "fullName" text not null,
  "phone" text not null,
  "idNumber" text,
  "county" text not null,
  "constituency" text not null,
  "ward" text not null,
  "pollingStation" text,
  "status" "MemberStatus" not null default 'ACTIVE',
  "recordStatus" "RecordStatus" not null default 'COMPLETE',
  "consentGiven" boolean not null default false,
  "consentAt" timestamp(3),
  "consentText" text,
  "source" text not null default 'SELF',
  "registeredAt" timestamp(3) not null default now(),
  "registeredById" text references "User"("id"),
  "createdAt" timestamp(3) not null default now(),
  "updatedAt" timestamp(3) not null default now(),
  "deletedAt" timestamp(3)
);
create index "Member_phone_idx" on "Member"("phone");
create index "Member_idNumber_idx" on "Member"("idNumber");
create index "Member_county_constituency_ward_idx" on "Member"("county", "constituency", "ward");
create index "Member_recordStatus_idx" on "Member"("recordStatus");
create index "Member_registeredAt_idx" on "Member"("registeredAt");

-- Follow-ups
create table "FollowUp" (
  "id" text primary key,
  "memberId" text not null references "Member"("id") on delete cascade,
  "type" "FollowUpType" not null,
  "status" "FollowUpStatus" not null default 'OPEN',
  "notes" text,
  "assignedToId" text references "User"("id"),
  "createdAt" timestamp(3) not null default now(),
  "updatedAt" timestamp(3) not null default now(),
  "resolvedAt" timestamp(3)
);
create index "FollowUp_status_idx" on "FollowUp"("status");
create index "FollowUp_assignedToId_idx" on "FollowUp"("assignedToId");

-- Audit log
create table "AuditLog" (
  "id" text primary key,
  "userId" text references "User"("id") on delete set null,
  "action" text not null,
  "entity" text not null,
  "entityId" text,
  "details" text,
  "ip" text,
  "createdAt" timestamp(3) not null default now()
);
create index "AuditLog_entity_entityId_idx" on "AuditLog"("entity", "entityId");
create index "AuditLog_createdAt_idx" on "AuditLog"("createdAt");

-- Settings
create table "Setting" (
  "key" text primary key,
  "value" text not null,
  "updatedAt" timestamp(3) not null default now()
);

-- Lock everything down: the app connects server-side as postgres (bypasses RLS).
-- No anon/authenticated policies = publishable key cannot read or write anything.
alter table "User" enable row level security;
alter table "Session" enable row level security;
alter table "Member" enable row level security;
alter table "FollowUp" enable row level security;
alter table "AuditLog" enable row level security;
alter table "Setting" enable row level security;
