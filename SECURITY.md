# PathTracker Security Architecture & Testing Guide

PathTracker is a single-user private career command center. Security controls are enforced across authentication, network edge routing, database Row Level Security (RLS), server validation, and HTTP response headers.

## 1. Authentication & Session Protection

- **Methods:** Email + password sign-in/sign-up and Google OAuth PKCE via `@supabase/ssr` (`src/features/auth/actions.ts`, `src/app/auth/callback/route.ts`).
- **Server Verification:** Protected server routes and API handlers call `supabase.auth.getUser()` (`getAuthenticatedUser()` in `src/lib/supabase/server.ts`), never trusting unverified client cookies or `getSession()`.
- **Route Protection (`src/proxy.ts`):** Refreshes Supabase session cookies and redirects unauthenticated page visitors to `/login`. Unauthenticated `/api/*` requests receive `401 Unauthorized`.
- **Account Enumeration Prevention (`src/features/auth/errors.ts`):** Sign-in failures always return `"Invalid email or password. Please check your credentials and try again."` Sign-up requests return a neutral notice regardless of whether the email already exists.
- **Open Redirect Prevention (`src/lib/security/redirect.ts`):** All `next` redirect targets are validated to permit relative same-origin paths only, blocking `//`, `/\`, external URLs, and control characters.
- **Rate Limiting (`src/lib/security/rate-limit.ts`):** Sliding-window rate limits guard sign-in (`8 / 5 min`), sign-up (`5 / 15 min`), OAuth initiation (`12 / 5 min`), and API mutations (`30 / min`) per client IP.

## 2. Database Isolation (Postgres Row Level Security)

All 13 application tables in `supabase/migrations/00000000000001_pathtracker_schema.sql` enforce:

- `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY`
- `REVOKE ALL ... FROM anon, public` and `GRANT ... TO authenticated`
- Explicit `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policies enforcing `auth.uid() = user_id` (`USING` and `WITH CHECK`)
- Composite owner foreign keys `(user_id, parent_id)` on child tables (`tasks`, `job_postings`, `applications`, `reminders`) so cross-tenant foreign key linking is impossible even at the SQL level
- `NOT NULL`, bounded lengths, URL protocol `CHECK` constraints (`^https?://`), numeric range `CHECK` constraints, indexes on `user_id`, and automatic `updated_at` triggers

## 3. Server Validation & Secret Handling

- **Zod Everywhere (`src/lib/validations/common.ts`, `src/lib/validations/entities.ts`):** Every form and server boundary validates input with Zod, strips control/zero-width characters (`sanitizeText`), enforces strict length limits, and restricts URLs strictly to `http://` and `https://`.
- **No Service-Role Exposure:** The runtime application uses only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. `SUPABASE_SERVICE_ROLE_KEY` is never referenced in `src/` and is never exposed to the browser.

## 4. HTTP Security Headers

Configured globally in `next.config.ts` via `src/lib/security/headers.ts`:

- `Content-Security-Policy` (restricts scripts, styles, fonts, connections to `'self'` and Supabase, blocks `object-src`, `frame-ancestors 'none'`, restricts `base-uri` and `form-action`)
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()`
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- `poweredByHeader: false` in `next.config.ts`

## 5. How to Test Security Controls

### Automated Security Suite (Vitest)

```bash
npm test
```

The automated suite in `tests/security/` verifies:

1. **RLS & Schema Integrity (`rls-schema.test.ts`):** Verifies every migration table enables/forces RLS, revokes `anon`, defines all 4 `auth.uid() = user_id` policies, and sets constraints/triggers.
2. **Cross-User Isolation (`rls-isolation.test.ts`):** Verifies User A vs User B isolation on the server data-access layer (plus live Postgres RLS integration tests when `SUPABASE_TEST_URL`, `SUPABASE_TEST_ANON_KEY`, and `SUPABASE_TEST_SERVICE_ROLE_KEY` are set in the test environment).
3. **Validation, Sanitization, Rate Limiting & Headers (`validation-and-auth.test.ts`):** Verifies Zod rejects dangerous URLs/oversized payloads/invalid ranges, rate limiting blocks brute-force bursts, auth errors never leak account existence, open redirects fail closed, and no service-role keys appear in `src/`.

### Manual Verification Checklist

1. Visit `http://localhost:3000/` in an incognito window — confirm `307` redirect to `/login`.
2. Call `GET /api/tasks` or `POST /api/tasks` unauthenticated — confirm `401 Unauthorized`.
3. Inspect response headers (`curl -I http://localhost:3000/login`) — confirm `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security`.
4. Attempt >8 rapid failed logins on `/login` — confirm generic error messages first, then rate-limit protection.
