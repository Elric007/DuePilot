# DuePilot

> **Never miss what matters.** Turn important documents into actionable deadlines.

DuePilot is an AI-powered document and deadline management SaaS for individuals, freelancers, and small businesses, supporting both **Personal** and **Business** workspaces on a unified, tenant-isolated engine.

## Tech Stack
- **Frontend:** Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend & ORM:** Next.js Route Handlers (`/api/v1/*`), Prisma ORM, PostgreSQL
- **Authentication:** Auth.js v5 (Credentials + JWT sessions + `src/proxy.ts`)
- **Private Storage:** Supabase Storage (private bucket + short-lived signed URLs; local HMAC-signed fallback for dev)
- **AI Extraction:** Google Gemini API (`@google/genai`) with strict Zod schema validation & human-in-the-loop review
- **Reminders & Email:** Trigger.dev (`schedules.task`) / Vercel Cron + Resend (`resend`)
- **Testing:** Vitest

## Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment:**
   Copy `.env.example` to `.env` and set `DATABASE_URL`, `AUTH_SECRET`, and optionally `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `RESEND_API_KEY`, and `CRON_SECRET`.
3. **Run database migrations:**
   ```bash
   npx prisma migrate dev
   ```
4. **Start the dev server:**
   ```bash
   npm run dev
   ```
5. **Run tests, lint, and production build:**
   ```bash
   npm test
   npm run lint
   npm run build
   ```

<!-- Minor test change for pull request workflow -->
