# Collective Content Engine

MVP web app for multi-workspace content planning with **Proactive** (essay → monthly plan) and **Reactive** (news items → suggestions) engines.

## Tech stack

- Next.js 14 (App Router), TypeScript, Tailwind CSS
- Supabase: Auth (magic link) + Postgres (multi-tenant)
- OpenAI (gpt-4o-mini / gpt-4.1-mini) for generation
- Resend (optional) for digest email
- Deployable to Netlify

## Run locally

1. **Clone and install**

   ```bash
   cd collective-content-engine
   yarn install
   # or: npm install
   ```

2. **Supabase**

   - Create a project at [supabase.com](https://supabase.com).
   - In the SQL Editor, run the migrations in order:
     - `supabase/migrations/001_schema_and_rls.sql`
     - `supabase/migrations/002_seed_interregnum.sql`
   - In Authentication → URL Configuration set:
     - Site URL: `http://localhost:3000`
     - Redirect URLs: `http://localhost:3000/auth/callback`

3. **Env**

   ```bash
   cp .env.example .env.local
   ```

   Fill in:

   - `NEXT_PUBLIC_SUPABASE_URL` — project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — anon key
   - `SUPABASE_SERVICE_ROLE_KEY` — service role (for first-user workspace assignment)
   - `OPENAI_API_KEY` — OpenAI API key
   - `NEXT_PUBLIC_APP_URL` — `http://localhost:3000` (for magic link redirect)
   - Optional: `RESEND_API_KEY`, `DIGEST_FROM_EMAIL` for digest email

4. **Dev server**

   ```bash
   yarn dev
   # or: npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000). Sign in with email (magic link). You’ll be added to the default “Interregnum” workspace. Use **Brand Pack** and **Content Plan** to set config, then **Proactive** or **Reactive** to generate posts.

## Deploy to Netlify

1. **Build**

   - Build command: `yarn build` (or `npm run build`) (or `npm run build`)
   - Publish directory: `.next` (or use Netlify’s Next.js plugin; they detect Next and set this)

   Netlify’s default Next.js support uses `next build` and doesn’t need a custom publish dir.

2. **Env in Netlify**

   Add the same variables as in `.env.local` (including `NEXT_PUBLIC_APP_URL` = your Netlify URL, e.g. `https://your-app.netlify.app`).

3. **Supabase redirect**

   In Supabase Authentication → URL Configuration, add your production URL and redirect:

   - Redirect URLs: `https://your-app.netlify.app/auth/callback`

## Routes

- `/` — home (link to sign in)
- `/login` — magic link sign in
- `/auth/callback` — OAuth/magic link callback
- `/app` — app shell (redirects to `/app/proactive`)
  - `/app/proactive` — essay → monthly plan
  - `/app/reactive` — news items → suggestions
  - `/app/brand-pack` — edit brand pack JSON
  - `/app/content-plan` — edit monthly config & asset mix
  - `/app/exports` — export approved posts (CSV/JSON), digest email

## Database

Tables: `workspaces`, `workspace_members`, `brand_packs`, `content_plans`, `essays`, `generations`, `posts`. RLS ensures users only access data for workspaces they belong to. Run the two SQL migrations in the Supabase SQL Editor.
