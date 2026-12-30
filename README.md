# PathTracker

A private career-goal command center designed for a BS Computer Science student (graduating late 2028) and chemical plant apprentice at FFC, built to track readiness for **IT Management Trainee Officer (MTO)** roles at major Pakistani industrial enterprises (FFC, Fatima Fertilizer, HUBCO, PARCO) alongside **international graduate IT opportunities** (UAE, Qatar, Saudi Arabia, Turkey, China).

## Tech Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript (`strict: true`)
- **Styling & UI:** Tailwind CSS v4, Geist Sans / Instrument Serif / Geist Mono, Radix UI, `vaul`, `cmdk`, `sonner`, Lucide icons
- **Animation:** Framer Motion with spring tokens & `@number-flow/react` tabular counters
- **Data Visualization & Drag-and-Drop:** Recharts, `@dnd-kit/core` + `@dnd-kit/sortable`
- **Forms & Validation:** React Hook Form, Zod, `date-fns`
- **Backend:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`) with Postgres Row Level Security
- **Tooling:** ESLint, Prettier (`prettier-plugin-tailwindcss`), Git

## Project Structure

```text
pathtracker/
├── .env.example
├── .gitignore
├── .prettierrc
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── tsconfig.json
├── supabase/
│   └── migrations/
└── src/
    ├── app/                  # App Router pages, layouts, error & loading states
    ├── components/
    │   ├── ui/               # Customized design-system primitives
    │   └── shared/           # Theme provider, command palette, empty states, shell helpers
    ├── features/
    │   ├── auth/
    │   ├── dashboard/
    │   ├── targets/
    │   ├── roadmap/
    │   ├── apprenticeship/
    │   ├── skills/
    │   └── settings/
    ├── lib/
    │   ├── motion.ts         # Shared Framer Motion variants and transitions
    │   ├── supabase/         # Supabase browser/server/middleware helpers
    │   ├── validations/      # Shared Zod schemas
    │   └── utils.ts          # Class merging and formatting utilities
    └── types/                # Shared TypeScript domain and database types
```

## Setup Instructions

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and add your Supabase project URL and anonymous key:

   ```bash
   cp .env.example .env.local
   ```

   > Never commit `.env.local` or any secret keys to version control.

3. **Run the development server:**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000). In development mode, the interactive design system showcase is available at [http://localhost:3000/design-system](http://localhost:3000/design-system).

4. **Quality checks:**
   ```bash
   npm run typecheck
   npm run lint
   npm run format:check
   npm run build
   ```


## Testing

- **Unit & Security Tests (Vitest):**
  ```bash
  npm test
  ```
- **End-to-End Tests (Playwright):**
  ```bash
  npx playwright install chromium
  npm run test:e2e
  ```
  To run the authenticated E2E flows (login, add job, move application, complete milestone), set `E2E_TEST_EMAIL` and `E2E_TEST_PASSWORD` in your environment before running `npm run test:e2e`.

## Vercel Deployment Guide

### 1. Environment Variable Checklist

Set these variables in **Vercel Project Settings → Environment Variables** (never commit `.env.local`):

| Variable | Required | Scope | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Production / Preview | Your Supabase project URL (`https://<project-ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Production / Preview | Supabase public anon key (safe for client with RLS enabled) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes (for Cron) | Server-only (Production) | Used exclusively by `/api/cron/reminders` and `/api/cron/careers-monitor` |
| `CRON_SECRET` | Yes (for Cron) | Server-only (Production) | Random secret (>= 12 chars); Vercel sends `Authorization: Bearer <CRON_SECRET>` |
| `TELEGRAM_BOT_TOKEN` | Optional | Server-only (Production) | Bot token from `@BotFather` for deadline & careers-monitor Telegram alerts |

### 2. Step-by-Step Deployment

1. **Apply all Supabase SQL migrations** in order (`supabase/migrations/00000000000000` through `00000000000004`) via the Supabase SQL Editor.
2. **Configure Supabase Auth Redirect URLs** in **Authentication → URL Configuration**:
   - Site URL: `https://<your-vercel-domain>`
   - Redirect URLs: `https://<your-vercel-domain>/auth/callback`
3. **Import repository in Vercel** and select the Next.js framework preset (`npm run build`).
4. **Add the Environment Variables** from the checklist above.
5. **Deploy** and verify `vercel.json` Cron Jobs (`/api/cron/reminders` daily at 09:00 UTC and `/api/cron/careers-monitor` at 08:00 & 20:00 UTC) appear under **Project → Settings → Cron Jobs**.
6. **Smoke check** the deployed URL: verify `/login` loads, unauthenticated `/jobs` redirects to `/login`, and `/api/cron/reminders` returns `401` without `CRON_SECRET`.
