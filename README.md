<<<<<<< HEAD
# GrowMyFood

GrowMyFood is a responsive gardening companion for planning a vegetable garden, tracking care, checking live weather, recording harvests, and connecting with other growers. It runs in a local demo mode by default and can use Supabase for accounts and shared data.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Run locally

```powershell
npm install
npm run dev
```

Garden, task, harvest, profile, community, marketplace, and health-check demo data is stored in this browser. The original `myPlants`, `tasks`, and `harvests` localStorage keys remain in use; the app does not clear or replace them. Signing in with Supabase copies existing local garden records to the account and merges records by ID.

## Supabase accounts and shared records

1. Create a Supabase project.
2. Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor. It creates the tables and Row Level Security policies used by the app.
3. In **Project Settings → API**, copy the project URL and the **publishable/anon key**. Never use a Supabase `service_role` key in this frontend.
4. Copy `.env.example` to `.env.local` and set:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

5. In Supabase Authentication, configure the site URL and allowed redirect URLs for your local and deployed app. Set email confirmation and password recovery options to match your project.
6. Restart Vite after changing environment variables.

With no Supabase values, the app continues to work in local demo mode. With Supabase configured, account registration, sign-in, sign-out, password recovery, profile saving, private garden/harvest/health-check sync, and shared community/marketplace records are enabled. RLS policies are the enforcement boundary for online private records.

## Live weather

Weather uses the Open-Meteo geocoding and forecast APIs directly; no API key is required. Search for a city in **Weather**. Weather is not shown until the service returns real location and forecast data.

## AI assistant (optional)

The assistant is explicitly labelled **Demo mode** unless the server AI request succeeds. The browser never receives an AI provider secret.

For Vite development, add server-only values to `.env.local`:

```dotenv
AI_API_KEY=YOUR_PROVIDER_API_KEY
AI_MODEL=gpt-4o-mini
VITE_AI_ENABLED=true
```

`AI_API_KEY` and `AI_MODEL` are read only by the Vite server middleware. Do not prefix secrets with `VITE_`, commit them, or place them in client-side code. The backend endpoint is [`api/assistant.js`](./api/assistant.js); it validates input, limits request size, bounds conversation history, applies a basic in-memory request limit, and returns explicit provider errors. On a serverless deployment such as Vercel, configure `AI_API_KEY` and optional `AI_MODEL` as server environment variables and `VITE_AI_ENABLED=true` as a build environment variable so the app calls the deployed `/api/assistant` route. Production deployments should additionally apply provider/account-level quotas and platform rate limiting.

Without these settings, the app gives clearly labelled, general offline gardening guidance and does not claim that a real AI service is connected.

## Plant health

Photo and symptom histories can be saved locally or privately synced to Supabase. Image-analysis is not configured; the health section clearly uses a manual symptom guide and does not claim confirmed diagnoses.

## Marketplace and community

Marketplace listings do not take payments. Sellers can optionally share a contact email; buyers contact them outside the app. In demo mode, posts and listings are local to the current browser. With Supabase configured and an account signed in, posts, likes, comments, reports, and listings use the shared database tables and RLS.

## Checks

```powershell
npm run lint
npm run build
```
=======
# genxcodeeeeeee
>>>>>>> 7fbc148f12f3a3b86a137b1c4bcb84687650f775
