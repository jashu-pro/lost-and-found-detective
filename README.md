# The Lost & Found Detective

An AI-powered campus lost-and-found recovery platform built with **Next.js 16**, **Supabase**, and **Google Gemini**. Users can report lost or found items with compressed photo uploads and hidden ownership clues, extract visual traits automatically with Gemini Vision, discover AI-scored matches, verify true ownership through a human-in-the-loop workflow, and complete recovery with a campus handoff code.

---

## Architecture & Core Features

### Multi-Agent Matching Pipeline (`src/agents/`)
- **Central Orchestrator (`orchestrator.ts`)**: Coordinates the end-to-end matching workflow asynchronously after item submission (`createLostItemReport` / `createFoundItemReport` return `201` immediately without blocking on AI).
- **Search Agent (`search-agent.ts`)**: Filters candidate lost/found pairs.
- **Image Analysis Agent (`image-analysis-agent.ts`)**: Extracts structured JSON visual attributes (`objectType`, `primaryColors`, `shape`, `brandMarkings`, `distinguishingFeatures`, `condition`, `summary`) from uploaded photos.
- **Matching Agent (`matching-agent.ts`)**: Scores candidate pairs with transparent reasoning across visual, description, category, location, and time signals.
- **Verification Agent (`verification-agent.ts`)**: Generates ownership challenge questions from private clues (without leaking answers) and evaluates claimant responses.
- **Notification Agent (`notification-agent.ts`)**: Creates match, verification, and recovery alerts.
- **Resilient Gemini Client (`gemini-client.ts`)**: Orders requests across `gemini-4-hydrogen` → `gemini-2.5-flash` with per-call timeouts (`withTimeout`), automatically falling back to deterministic heuristic scoring when rate-limited or offline.

### Security, Auth & Human-in-the-Loop Verification
- **Self-Service Auth (`/auth`)**: Sign In and Create Account tabs backed by Supabase Auth, plus automatic Demo Mode fallback when Supabase env vars are absent.
- **Ownership-Protected Actions**:
  - `PATCH /api/verification` (Confirm Ownership / Reject / Mark Recovered) is restricted server-side to the item's reporter/finder or a `moderator`/`admin` (`403 Forbidden` otherwise).
  - `PATCH` / `DELETE /api/items/[type]/[id]` lets reporters close or delete their own reports from `/items/[type]/[id]`.
- **Safe Campus Handoff (`/verification`)**: Once ownership is confirmed, generates a pickup **Handoff Code (`LAF-XXXXXX`)** for safe desk or in-person recovery.
- **Client-Side Image Compression (`ItemReportForm.tsx`)**: Automatically resizes/compresses photos over 400 KB (max `1200px` JPEG) before upload to Supabase Storage and Gemini Vision analysis.
- **Responsive UI**: Compact 2-column mobile card grids, typed location inputs, and a full-width mobile navigation drawer with sign-out support.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Turbopack), React 19, TypeScript 5 |
| Styling & Icons | Tailwind CSS 4, Lucide React, `next/image` |
| AI / Vision | Google Gemini (`@google/genai`) with model fallback & timeout guards |
| Backend & Auth | Supabase (`@supabase/supabase-js`, `@supabase/ssr`), PostgreSQL, RLS, Storage |
| Validation | Zod |

---

## Project Structure

```text
├── scripts/
│   └── smoke-test.mjs           # Automated route & security-invariant smoke test
├── src/
│   ├── agents/                  # Multi-agent pipeline & resilient Gemini client
│   ├── app/
│   │   ├── api/                 # Route handlers (items, matches, verification, notifications, upload, ai/*)
│   │   ├── auth/                # Campus Sign In & Create Account
│   │   ├── items/               # Filterable catalog & [type]/[id] detail + Close/Delete actions
│   │   ├── matches/             # AI match review & on-demand 5-agent scan
│   │   ├── notifications/       # Activity & match alerts
│   │   ├── report-found/        # Found item report form
│   │   ├── report-lost/         # Lost item report form
│   │   ├── verification/        # Ownership verification & Safe Campus Handoff
│   │   └── page.tsx             # Main dashboard
│   ├── components/              # UI primitives, AppShell, ItemReportForm
│   ├── lib/                     # Supabase clients, data-store, validations, demo-data, utils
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
3. This creates all 10 tables (`profiles`, `lost_items`, `lost_item_private`, `found_items`, `found_item_private`, `matches`, `verification_questions`, `verification_attempts`, `notifications`, `agent_logs`), RLS policies, and storage buckets (`lost-item-images`, `found-item-images`).

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser and create an account on `/auth`.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the production application |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint checks |
| `npm run test:smoke` | Verify core files and authorization invariants |
