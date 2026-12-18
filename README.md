# Membership Management System — Kiamaina Ward

A secure, role-based web application for **Kiamaina Ward** (Bahati Constituency,
Nakuru County, Ward Code **0867**) — branded for the Office of
**Zipporah Wairimu Kamau, MCA**. It provides a dashboard analytics,
member records, follow-up workflows, team management, polling-station
reporting, and import/export.

- Public visitors see a branded campaign splash (`src/ziporah/`) when the
  app opens or the registration link is clicked, then proceed automatically.
- Members register at one of the ward's **21 polling stations / registration
  centres** (see `src/lib/geo.ts` → `POLLING_STATIONS`).

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 4**
- **Prisma 6** ORM — SQLite by default (`prisma/dev.db`), Postgres supported
  by changing the datasource provider and `DATABASE_URL`
- **Auth**: bcrypt password hashing, JWT (jose) session cookies backed by
  DB-stored sessions (revocable), role-based access control
- **Charts**: Recharts · **Reports**: CSV / Excel (SheetJS) / PDF (jsPDF)
- **Validation**: Zod · **Import parsing**: PapaParse + SheetJS

## Quick start

```bash
npm install
cp .env.example .env        # set DATABASE_URL and a strong SESSION_SECRET
npm run setup               # creates schema + seeds demo data
npm run dev                 # http://localhost:3000
```

Default seeded login:

| Email | Password | Role |
|---|---|---|
| `admin@party.local` | `ChangeMe123!` | Super Administrator |
| `officer@party.local` | `ChangeMe123!` | Registration Officer |
| `manager@party.local` | `ChangeMe123!` | Team Manager |

> Change these passwords immediately after first login (Team → Reset password).

Public self-registration form: `http://localhost:3000/register`

## Staff referral links

Each active staff account has a shareable registration link:

```
/register?ref=<staffUserId>
```

Copy it from **Team → Copy reg. link**. Registrations submitted through the
link are credited to that staff member (`registeredById`), tagged with
`source = REFERRAL`, and recorded in the audit log
(`MEMBER_REFERRAL_REGISTER`).

## Roles & permissions

| Permission | Super Admin | Admin | Team Manager | Registration Officer |
|---|---|---|---|---|
| Dashboard | ✓ | ✓ | ✓ | ✓ |
| View/create/edit members | ✓ | ✓ | — | ✓ |
| Delete members | ✓ | ✓ | — | — |
| Export members | ✓ | ✓ | — | — |
| Follow-ups | ✓ | ✓ | — | ✓ |
| Manage team & roles | ✓ | — | ✓ | — |
| Reports | ✓ | ✓ | — | — |
| Import | ✓ | ✓ | — | — |
| Settings | ✓ | — | — | — |
| Audit log | ✓ | ✓ | ✓ | — |

Permission matrix: `src/lib/permissions.ts`.

## Database

Schema: `prisma/schema.prisma`

- `User` / `Session` — staff accounts & revocable sessions
- `Member` — membership records (soft-delete via `deletedAt`, consent fields,
  `source` channel, `recordStatus` workflow state)
- `FollowUp` — administrative follow-up cases assigned to staff
- `AuditLog` — accountability trail for all sensitive actions
- `Setting` — org branding, registration target, consent text, retention days

Migrations: `npx prisma db push` (dev) or `prisma migrate` for production.

### Switching to PostgreSQL / Supabase

1. Change `provider = "sqlite"` → `"postgresql"` in `schema.prisma`.
2. Set `DATABASE_URL` to your Postgres connection string.
3. `npx prisma db push` then `npm run db:seed`.

Row-level security policies should be added when deploying to Supabase —
the app currently enforces authorization in server actions and route handlers.

## Security notes

- Passwords hashed with bcrypt (cost 12); sessions are random 256-bit tokens
  stored as SHA-256 hashes — the raw token never touches the DB.
- Session cookies: `httpOnly`, `sameSite=lax`, `secure` in production.
- All mutations are server actions that re-check permissions and write
  `AuditLog` entries (logins, creates, edits, deletes, exports, imports,
  settings changes, user management).
- National ID numbers are optional, masked on the member detail page, and
  excluded from nothing — collect only with a documented lawful basis
  (Kenya Data Protection Act, 2019). `idNumberRequired` is off by default.
- Deleting a member anonymizes personal fields immediately (`[Deleted]`,
  phone replaced, ID nulled) while preserving aggregate statistics.
- No political profiling or targeted messaging features are implemented;
  follow-ups exist only for administrative record completion.

## Project structure

```
src/
  app/
    (app)/            authenticated area (dashboard layout w/ sidebar)
      dashboard/      stats + charts (real DB aggregates)
      members/        list, detail, edit, add
      follow-ups/     administrative follow-up queue
      team/           staff accounts, roles, reg links, activity counts
      reports/        geo analytics + PDF/CSV/Excel export
      import-export/  bulk CSV/XLSX import + export
      settings/       org config, targets, consent, retention
      audit/          audit log viewer
    api/export/       members & report export endpoints (CSV/XLSX)
    login/  register/ public pages
  components/         shared UI (status badge)
  lib/
    auth.ts           sessions, JWT, requireUser/requirePermission
    permissions.ts    role → permission matrix
    actions/          server actions (auth, members, followups, team, settings, import)
    db.ts  audit.ts  settings.ts  validation.ts  geo.ts  export-data.ts
prisma/               schema + seed
```

## Useful commands

```bash
npm run dev          # dev server
npm run build        # production build
npm start            # run production build
npm run lint         # eslint
npm run db:push      # sync schema to DB
npm run db:seed      # seed demo admin + members
npm run setup        # db:push + seed
```

## Deployment (Vercel)

1. Push to a Git repository and import into Vercel.
2. Add env vars: `DATABASE_URL`, `SESSION_SECRET` (long random string).
3. For production persistence use PostgreSQL (Neon/Supabase/RDS) — the
   committed schema targets SQLite for local development; switch the
   datasource provider as described above.
4. Run `npx prisma db push` (or `migrate deploy`) against the production DB,
   then seed the first admin and change its password.

## Administrator user guide

- **Dashboard**: totals, 30-day registration trend, county breakdown,
  record-status distribution, progress vs. target.
- **Members**: search/filter/paginate; open a record to edit fields, change
  record status, request deletion (anonymizes data), or restore.
- **Follow-ups**: work the queue — assign to staff, start, resolve.
- **Team**: create staff accounts, assign roles, activate/deactivate,
  reset passwords, copy each member's referral registration link.
- **Reports**: filter by date range and county; export PDF/CSV/Excel.
  Reports contain aggregates only.
- **Import/Export**: upload CSV/XLSX (validated, duplicates skipped) or
  download filtered exports.
- **Settings** (Super Admin): org name/logo, registration target, public
  registration toggle, ID requirement, consent text, retention period.
- **Audit**: every sensitive action is logged with user, timestamp, IP.
