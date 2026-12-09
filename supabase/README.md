# Supabase Setup Guide — The Lost & Found Detective

## 1. Run the SQL Migration
1. Open your Supabase project dashboard.
2. Navigate to **SQL Editor** in the left sidebar.
3. Click **New Query**.
4. Copy the entire contents of `supabase/migrations/001_initial_schema.sql` and paste it into the editor.
5. Click **Run** to create all tables (`profiles`, `lost_items`, `lost_item_private`, `found_items`, `found_item_private`, `matches`, `verification_questions`, `verification_attempts`, `notifications`, `agent_logs`), indexes, Row Level Security (RLS) policies, Data API grants, and Storage buckets (`lost-item-images`, `found-item-images`).

## 2. Configure Environment Variables
Copy `.env.example` to `.env.local` in the project root and fill in:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `GEMINI_API_KEY` (server-side only)
- Optional: `SUPABASE_SERVICE_ROLE_KEY` (server-side only; never exposed to browser code)

## 3. Verify Data API Exposure
In Supabase Dashboard → **Settings → API**, ensure the `public` schema is in the **Exposed schemas** list. All tables have RLS enabled and explicit grants for `anon` and `authenticated` roles.
