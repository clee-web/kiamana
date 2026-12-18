# Security & Data Protection

## Authentication & sessions

- Passwords are hashed with bcrypt (cost 12). Plaintext passwords are never stored or logged.
- Sessions use a random 256-bit token; only its SHA-256 hash is stored in the `Session` table. The JWT cookie carries the hash reference, so sessions can be revoked server-side (e.g. on deactivation).
- Cookies are `httpOnly`, `sameSite=lax`, `secure` in production, 7-day expiry.
- Set `SESSION_SECRET` to a long random value in production; the app refuses to start auth without it.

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
- Rotate `SESSION_SECRET` periodically (invalidates all sessions).
- Review `/audit` for anomalous exports or failed logins.
- When migrating to Supabase/Postgres, add Row Level Security policies as defense-in-depth; the app enforces authz in the service layer regardless.
