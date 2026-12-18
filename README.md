# CEFR75.uz

Online preparation platform for the **Uzbekistan Multilevel CEFR exam** (B1–C1), for students, teachers and schools.
Interface in **Uzbek (Latin), Russian and English**.

> All scores on this platform are practice estimates, not official UZBMB results.

## Status

| Stage | Status |
|---|---|
| 1. Research & planning | ✅ Exam specification + architecture (in the Claude project) |
| 2. Foundation | 🚧 Database, security rules, sign-up/login, roles, parent consent, panels |
| 3–10 | Planned — see the roadmap in the Stage 1 document |

## Tech stack

- **Next.js 16** (App Router, `src/proxy.ts`), TypeScript, Tailwind CSS 4
- **Supabase**: PostgreSQL, Auth, Row-Level Security (project `nhnxxvqcwesjytlkbxzb`, Frankfurt)
- **Vitest** for unit tests; SQL tests for security rules
- Hosting: **Vercel**

## Project structure

```
src/
  app/[lang]/        pages, one folder per route, under /uz /ru /en
    student/ teacher/ school/ admin/   role panels (guarded in each layout.tsx)
  app/auth/callback/ landing point for email links (confirm, reset, invite)
  modules/           business logic: auth, teacher, admin, exam (scoring)
  adapters/          external services behind interfaces (messaging, ai, speech, payments) — mock by default
  components/        ui (design system), layout, forms
  i18n/              config + dictionaries (uz.json, ru.json, en.json)
  proxy.ts           language redirect + Supabase session refresh
supabase/
  migrations/        database structure (never edit an applied migration — add a new one)
  tests/             security tests runnable on plain PostgreSQL
```

## Local development

```bash
npm install
cp .env.example .env.local     # fill in the values (see below)
npm run dev                    # http://localhost:3000
```

| Variable | Where to find it | Secret? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | no |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys (publishable) | no |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys (secret / service_role) | **yes — server only, never commit** |
| `MESSAGING_PROVIDER` etc. | `mock` until a provider is chosen | no |

## Checks

```bash
npm run lint
npm run typecheck
npm test            # unit tests (score conversion: official anchors 8→47, 12→61)
npm run test:db     # migrations + 25 security checks (needs a local PostgreSQL; set PGHOST/PGPORT/PGUSER)
```

GitHub Actions runs all of these on every push (`.github/workflows/ci.yml`).

## Test mode: outbox

No email/SMS provider is connected yet. Messages the platform itself sends (e.g. the **parent consent link** for students under 16)
are stored in the database instead and shown to platform admins at **/uz/admin/outbox**.
Supabase's own emails (confirm sign-up, reset password, teacher invitation) are sent by Supabase's built-in mailer,
which is rate-limited and meant for testing only.

## Deployment (Vercel)

1. The Vercel project is connected to this repository; every push to `main` deploys.
2. Environment variables are set in Vercel → Project → Settings → Environment Variables.
3. In Supabase → Authentication → URL Configuration, the **Site URL** and **Redirect URLs** must include the Vercel domain
   (e.g. `https://cefr75.vercel.app/**`).

## First platform admin

After the owner signs up, promote the account once in the Supabase SQL editor:

```sql
update public.profiles set role = 'platform_admin' where email = 'owner@example.com';
```

From then on, roles are changed in the admin panel (**Users**).
