# Security & Data Protection

## Authentication & sessions

- Staff authentication is delegated to **Supabase Auth** (email + password). Passwords are hashed by Supabase; plaintext is never stored or logged by this app.
- Sessions are Supabase SSR auth cookies (`sb-*-auth-token`, chunked), `httpOnly`, refreshable, and revocable via sign-out.
- Deactivating a staff account bans the Supabase Auth user (`ban_duration`) and blocks the profile via `User.isActive`; team password resets use the Admin API (`updateUserById`).
- `SUPABASE_SERVICE_ROLE_KEY` is server-only (`src/lib/supabase/admin.ts`) — never import it into client components.

## Authorization

- Role-based access control enforced in `src/lib/permissions.ts` and re-checked inside every server action (`requirePermission`) — UI hiding is cosmetic only.
- Route-level redirect via `src/proxy.ts`; real enforcement happens server-side.
- API export endpoints verify the session and permission before streaming data.

## Audit trail

`AuditLog` records: logins (success/failure), member create/update/delete/restore, status changes, follow-up changes, user management, imports, exports, settings changes — with user, entity, JSON details, IP and timestamp. View at `/audit` (requires `audit.view`).

## Data protection (Kenya Data Protection Act, 2019)

- Political affiliation is treated as sensitive personal data. The lawful basis for processing must be established by the organization before enabling collection; the system does not create political profiling or targeted messaging lists.
- National ID numbers are optional by default (`idNumberRequired` setting). They are masked on detail views and should only be collected where legally necessary.
- Consent text is configurable and stored per record with timestamp (`consentGiven`, `consentAt`, `consentText`).
- Deletion is a soft-delete that immediately anonymizes identifiers (`[Deleted]`, synthetic phone, nulled ID) while keeping non-identifying aggregates for reporting. `dataRetentionDays` documents the retention policy.
- Self-registration supports staff referral links (`?ref=`) for field attribution; attribution is recorded, never used for profiling.

## Operational recommendations

- Terminate TLS at the host (Vercel does this automatically).
- Back up the database regularly; Prisma supports `pg_dump` (Postgres) or file copy (SQLite).
- Rotate the Supabase service role key and database password periodically if exposure is suspected.
- Review `/audit` for anomalous exports or failed logins.
- When migrating to Supabase/Postgres, add Row Level Security policies as defense-in-depth; the app enforces authz in the service layer regardless.
