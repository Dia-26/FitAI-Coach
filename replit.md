# FitAI Coach

AI-powered personal fitness trainer web app — Phase 1 with auth, onboarding, dashboard, profile, and settings.

## Run & Operate

- `pnpm --filter @workspace/fitai-coach run dev` — run the frontend (port auto-assigned)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY` — auto-provisioned by Replit Clerk integration

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS v4, wouter, Framer Motion, Recharts
- Auth: Clerk (Replit-managed) — email/password + Google SSO
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/fitai-coach/` — React + Vite frontend
  - `src/App.tsx` — Clerk provider, routing, auth guards
  - `src/pages/` — Landing, Dashboard, Onboarding, Profile, Settings
  - `src/components/layout/Shell.tsx` — authenticated app shell (sidebar + nav)
  - `src/index.css` — Tailwind + theme (Outfit font, emerald palette)
- `artifacts/api-server/` — Express backend
  - `src/routes/profile.ts` — GET/POST/PATCH /api/users/profile
  - `src/routes/dashboard.ts` — GET /api/dashboard/summary
  - `src/routes/workouts.ts` — GET /api/workout-history
  - `src/routes/achievements.ts` — GET /api/achievements (auto-seeds defaults)
  - `src/routes/settings.ts` — GET/PATCH /api/settings (auto-creates on first access)
  - `src/middlewares/requireAuth.ts` — Clerk JWT auth middleware
  - `src/middlewares/clerkProxyMiddleware.ts` — Clerk proxy for production
- `lib/api-spec/openapi.yaml` — OpenAPI source of truth
- `lib/db/src/schema/` — Drizzle schemas: userProfiles, userSettings, workoutHistory, achievements

## Architecture decisions

- **Clerk for auth** (not Firebase as originally requested): Replit-managed Clerk covers all requested auth flows (email/password, Google, forgot password, protected routes) without requiring external API setup.
- **Express + React+Vite** instead of FastAPI + Next.js: matches the monorepo's existing shared tooling and DB client.
- **User identity is Clerk userId** (string): all DB tables key on `clerk_user_id` text column — no separate users table needed since Clerk owns the auth state.
- **Achievements auto-seeded**: first GET to `/achievements` seeds the default badge set so the user always has something to unlock.
- **Settings auto-created**: first GET/PATCH to `/settings` creates defaults — no explicit POST needed.
- **Dashboard is real data + sensible defaults**: pulls actual workout history for streak/calorie totals; falls back gracefully for new users.

## Product

Phase 1 features:
1. **Landing page** — hero, features, testimonials, FAQ, pricing placeholder, auth CTAs
2. **Auth** — Clerk sign-in/sign-up with email+password and Google, forgot password, protected routes
3. **Onboarding wizard** — 4-step profile collection: personal info, body metrics, fitness goals, equipment/duration
4. **Dashboard** — stats cards (workout, calories, streak, goal, weekly progress), recent activity, workout history, achievements, upcoming plan
5. **Profile page** — view and edit all profile fields
6. **Settings page** — dark mode toggle, notification preferences, account settings, delete account dialog
7. **Navigation** — responsive sidebar (desktop) + bottom nav (mobile) for authenticated users

## User preferences

_Populate as needed._

## Gotchas

- After any OpenAPI spec change, re-run `pnpm --filter @workspace/api-spec run codegen` before editing routes.
- `@clerk/react` peer dep warnings about React 19.1.0 vs 19.0.3/19.2.x are harmless — the SDK works fine.
- Tailwind v4 with Clerk themes requires `tailwindcss({ optimize: false })` in vite.config.ts and `@layer theme, base, clerk, components, utilities;` as the first line of index.css.
- Do NOT use `<UserButton />` from Clerk — use `useUser()` instead for custom profile rendering.
- The Clerk dev key warning in console is expected — it switches to live keys automatically on publish.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See the `clerk-auth` skill for auth customization and troubleshooting
