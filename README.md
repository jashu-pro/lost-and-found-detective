# The Lost & Found Detective

An AI-powered campus lost-and-found recovery platform built with **Next.js 16**, **Supabase**, and **Google Gemini**. Users can report lost or found items with photos and private ownership clues, automatically extract visual attributes with Gemini Vision, discover AI-scored matches, and verify true ownership before handoff.

---

## Key Features

- **Lost & Found Reporting (`/report-lost`, `/report-found`)**: Submit detailed item reports with photo uploads, typed location entry, date/time, and a **private verification hint** kept hidden from public listings.
- **AI Visual Extraction**: Automatically analyzes uploaded item photos with Google Gemini (`@google/genai`) to extract visual characteristics, colors, and identifying details.
- **Multi-Agent Matching Orchestrator**: Coordinates five specialized agents to find and validate potential recoveries:
  1. **Search Agent** — filters candidate lost/found pairs.
  2. **Image Analysis Agent** — extracts structured visual traits from item photos.
  3. **Matching Agent** — scores candidate pairs and explains match reasoning.
  4. **Verification Agent** — generates ownership challenge questions from private clues.
  5. **Notification Agent** — creates alerts when matches or verifications occur.
- **Ownership Verification (`/verification`)**: Claimants answer AI-generated verification questions derived from private clues so owners/finders can confirm or reject claims safely.
- **Browse & Inspect Items (`/items`, `/items/[type]/[id]`)**: Filterable catalog of lost and found reports with status tracking.
- **Matches & Notifications (`/matches`, `/notifications`)**: Review AI match scores, trigger matching runs, and track recovery updates.
- **Supabase + Demo Mode**: Full PostgreSQL persistence, Row Level Security (RLS), Auth, and Storage buckets (`lost-item-images`, `found-item-images`) when Supabase is configured, plus an automatic demo mode fallback.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Turbopack), React 19, TypeScript |
| Styling & Icons | Tailwind CSS 4, Lucide React |
| AI / Vision | Google Gemini (`@google/genai`) |
| Backend & Auth | Supabase (`@supabase/supabase-js`, `@supabase/ssr`), PostgreSQL, RLS, Storage |
| Validation | Zod |

---

## Project Structure

```text
├── src/
│   ├── agents/                  # Multi-agent workflow (orchestrator, search, image-analysis, matching, verification, notification)
│   ├── app/
│   │   ├── api/                 # Route handlers (items, matches, verification, notifications, upload, ai/*)
│   │   ├── auth/                # Campus sign-in page
│   │   ├── items/               # Item catalog and [type]/[id] detail pages
│   │   ├── matches/             # AI match review & trigger page
│   │   ├── notifications/       # Activity & match alerts
│   │   ├── report-found/        # Found item report form
│   │   ├── report-lost/         # Lost item report form
│   │   ├── verification/        # Ownership verification workflow
│   │   └── page.tsx             # Main dashboard
│   ├── components/              # UI primitives, AppShell, ItemReportForm
│   ├── lib/                     # Supabase clients, data store, validations, demo data, utilities
│   └── types/                   # Shared TypeScript interfaces
└── supabase/
    ├── migrations/001_initial_schema.sql
    └── README.md
```

---

## Getting Started

### 1. Clone & Install

```bash
git clone https://github.com/jashu-pro/lost-and-found-detective.git
cd lost-and-found-detective
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

```env
# Supabase Configuration (Client & Server)
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key

# Optional Server-Only Service Role Key (never expose in browser code)
# SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Google Gemini API Key (Server-Side Only)
GEMINI_API_KEY=your-gemini-api-key
```

### 3. Set Up Supabase Database & Storage

1. Open your Supabase project's **SQL Editor**.
2. Paste the contents of [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) and click **Run**.
3. This creates all required tables (`profiles`, `lost_items`, `lost_item_private`, `found_items`, `found_item_private`, `matches`, `verification_questions`, `verification_attempts`, `notifications`, `agent_logs`), RLS policies, and storage buckets (`lost-item-images`, `found-item-images`).
4. In **Authentication → Users**, create a user (or enable your preferred auth method) to sign in at `/auth`.

### 4. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the production application |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint checks |
