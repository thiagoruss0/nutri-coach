# NutriSuit

NutriSuit is a nutrition and body-composition tracker. You set a goal (cut, maintain or gain), log what you eat, and follow your macros, weight and body composition over time, with AI helping to read labels, exam reports and progress photos.

**Live app:** [nutrisuit.org](https://nutrisuit.org) (7-day free trial, interface in Brazilian Portuguese)

## Features

**Nutrition**
- Guided onboarding that estimates your daily energy expenditure (TDEE) with the Mifflin-St Jeor formula and sets a calorie target.
- TDEE calculator that also covers Katch-McArdle, Harris-Benedict and the basal rate from your own bioimpedance exam.
- Daily dashboard with calories, protein, carbs and fat against your targets, for training and rest days.
- Meal logging with favorites, meal copying and a built-in database of about 200 common Brazilian foods.
- Barcode scanner backed by [Open Food Facts](https://world.openfoodfacts.org), and AI reading of nutrition labels from a photo.

**Body composition**
- Weight tracking with trend and projection charts, plus a weekly check-in.
- Bioimpedance history, with AI extraction of the data from a photo of the report.
- Before-and-after photo comparison, with an optional AI analysis.
- Weekly macro suggestions and goal alerts.

**Reports and data**
- AI-written monthly report, exportable as PDF.
- Export of your data as CSV or JSON, and account deletion from inside the app.

**App and business**
- Installable PWA. Changes made offline are queued and synced when the connection returns.
- Monthly and annual subscriptions through Stripe.
- Admin area with metrics, user management, invitations and the food database.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query, Recharts |
| PWA | vite-plugin-pwa (Workbox) |
| Backend | Supabase: PostgreSQL with Row Level Security, Auth, Storage, Edge Functions (Deno) |
| AI | Google Gemini models through the Lovable AI Gateway |
| Payments | Stripe |
| E-mail | Resend (admin invitations) |
| Hosting | Lovable |

## How it works

The browser talks to Supabase directly for everyday data, and Row Level Security limits each user to their own rows. Anything that needs a secret key (AI, Stripe, e-mail, admin actions) runs in an Edge Function.

```mermaid
flowchart LR
  A[React PWA] -->|user session + RLS| B[(PostgreSQL / Storage)]
  A -->|user token| C[Edge Functions]
  C --> B
  C --> D[AI Gateway]
  C --> E[Stripe]
  C --> F[Open Food Facts]
  C --> G[Resend]
```

Access to the paid pages comes from the `check-subscription` function, and the AI functions check it again on the server with the `check_user_access` database function.

## Getting started

You need [Node.js](https://nodejs.org) (tested with version 22) and your own [Supabase](https://supabase.com) project.

> **Use your own backend.** The `.env` file in this repository points to the live NutriSuit backend. Create a `.env.local` as shown below before running the app: it takes priority over `.env` and is ignored by Git.

1. Clone and install:

   ```sh
   git clone https://github.com/thiagoruss0/nutri-coach.git
   cd nutri-coach
   npm install
   ```

   Use `npm install`, not `npm ci`: `package-lock.json` is currently behind `package.json`.

2. Create `.env.local` with your project's values:

   ```sh
   VITE_SUPABASE_PROJECT_ID="your-project-ref"
   VITE_SUPABASE_URL="https://your-project-ref.supabase.co"
   VITE_SUPABASE_PUBLISHABLE_KEY="your-publishable-key"
   ```

3. Create the database. Apply every file in `supabase/migrations` in name order, then the ones in `drizzle/migrations`:

   ```sh
   for f in supabase/migrations/*.sql drizzle/migrations/*.sql; do
     psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"
   done
   ```

4. Set the secrets listed below and deploy the functions with the [Supabase CLI](https://supabase.com/docs/guides/cli):

   ```sh
   supabase functions deploy --project-ref your-project-ref
   ```

5. Start the app at `http://localhost:8080`:

   ```sh
   npm run dev
   ```

6. Sign up in the app, then make yourself an admin in the SQL editor:

   ```sql
   UPDATE public.user_roles SET role = 'admin'
   WHERE user_id = (SELECT id FROM auth.users WHERE email = 'you@example.com');
   ```

### Edge Function secrets

| Secret | Used for |
|---|---|
| `STRIPE_SECRET_KEY` | Subscription check, checkout and customer portal. Without it, only admins can open the paid pages |
| `LOVABLE_API_KEY` | AI features |
| `RESEND_API_KEY` | Invitation e-mails |

Supabase provides `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` on its own.

### Values to change in your own copy

- **Allowed origins:** the AI and barcode functions only accept browser calls from NutriSuit and Lovable domains. Add `http://localhost:8080` or your domain to `ALLOWED_ORIGINS` in each of them.
- **Stripe products:** price IDs are in `supabase/functions/create-checkout/index.ts`, and the publishable key and buy buttons in `src/pages/Pricing.tsx`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run lint` | ESLint (there are known errors still to be fixed) |
| `bun test supabase/functions/_tests` | Edge Function access tests, without network. Needs [Bun](https://bun.sh) |

## Project structure

```text
src/
  pages/            Screens, including settings/ and admin/
  components/       UI components (ui/ holds shadcn/ui)
  hooks/            Data access and business logic
  lib/, utils/      Offline sync queue, nutrition math, validation
supabase/
  functions/        Edge Functions
  migrations/       Database schema, policies and food data
drizzle/migrations/ Newer database migrations
```

## Development and deployment

The app is developed with [Lovable](https://lovable.dev), which syncs with the `main` branch of this repository. Publishing to [nutrisuit.org](https://nutrisuit.org) is a separate step, done in Lovable.

## License

This repository does not include a license, so default copyright applies.
