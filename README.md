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
