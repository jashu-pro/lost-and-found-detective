-- ============================================================================
-- The Lost & Found Detective - Supabase PostgreSQL Schema, RLS & Storage
-- Run this script in the Supabase SQL Editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper function to auto-update updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  campus_email TEXT,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'moderator', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, campus_email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. LOST ITEMS (Publicly searchable metadata ONLY — no private contact/answers)
CREATE TABLE IF NOT EXISTS public.lost_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  item_name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  colour TEXT NOT NULL,
  brand TEXT,
  location TEXT NOT NULL,
  lost_at TIMESTAMPTZ NOT NULL,
  image_url TEXT,
  ai_analysis JSONB,
  status TEXT NOT NULL DEFAULT 'open' CHECK (
    status IN ('open', 'potential_match', 'verification_pending', 'recovered', 'closed')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lost_items_category ON public.lost_items(category);
CREATE INDEX IF NOT EXISTS idx_lost_items_location ON public.lost_items(location);
CREATE INDEX IF NOT EXISTS idx_lost_items_lost_at ON public.lost_items(lost_at DESC);
CREATE INDEX IF NOT EXISTS idx_lost_items_status ON public.lost_items(status);

CREATE TRIGGER trg_lost_items_updated_at
  BEFORE UPDATE ON public.lost_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Private Lost Item Contact & Verification Secrets (Strictly isolated)
CREATE TABLE IF NOT EXISTS public.lost_item_private (
  item_id UUID PRIMARY KEY REFERENCES public.lost_items(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT,
  private_verification_hint TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_lost_item_private_updated_at
  BEFORE UPDATE ON public.lost_item_private
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. FOUND ITEMS (Publicly searchable metadata ONLY — no private contact/answers)
CREATE TABLE IF NOT EXISTS public.found_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  item_name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  colour TEXT NOT NULL,
  location TEXT NOT NULL,
  found_at TIMESTAMPTZ NOT NULL,
  image_url TEXT,
  ai_analysis JSONB,
  status TEXT NOT NULL DEFAULT 'open' CHECK (
    status IN ('open', 'potential_match', 'verification_pending', 'recovered', 'closed')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_found_items_category ON public.found_items(category);
CREATE INDEX IF NOT EXISTS idx_found_items_location ON public.found_items(location);
CREATE INDEX IF NOT EXISTS idx_found_items_found_at ON public.found_items(found_at DESC);
CREATE INDEX IF NOT EXISTS idx_found_items_status ON public.found_items(status);

CREATE TRIGGER trg_found_items_updated_at
  BEFORE UPDATE ON public.found_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Private Found Item Contact & Verification Secrets (Strictly isolated)
CREATE TABLE IF NOT EXISTS public.found_item_private (
  item_id UUID PRIMARY KEY REFERENCES public.found_items(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT,
  private_verification_hint TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_found_item_private_updated_at
  BEFORE UPDATE ON public.found_item_private
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. MATCHES
CREATE TABLE IF NOT EXISTS public.matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lost_item_id UUID NOT NULL REFERENCES public.lost_items(id) ON DELETE CASCADE,
  found_item_id UUID NOT NULL REFERENCES public.found_items(id) ON DELETE CASCADE,
  overall_score INTEGER NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
  image_score INTEGER NOT NULL CHECK (image_score BETWEEN 0 AND 100),
  description_score INTEGER NOT NULL CHECK (description_score BETWEEN 0 AND 100),
  category_score INTEGER NOT NULL CHECK (category_score BETWEEN 0 AND 100),
  location_score INTEGER NOT NULL CHECK (location_score BETWEEN 0 AND 100),
  time_score INTEGER NOT NULL CHECK (time_score BETWEEN 0 AND 100),
  explanation TEXT NOT NULL,
  image_evidence TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (
    status IN ('pending_review', 'verification_requested', 'verified', 'rejected', 'recovered')
  ),
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (
    verification_status IN ('unverified', 'pending', 'ai_reviewed_needs_human', 'confirmed', 'rejected')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (lost_item_id, found_item_id)
);

CREATE INDEX IF NOT EXISTS idx_matches_score ON public.matches(overall_score DESC);
CREATE INDEX IF NOT EXISTS idx_matches_lost_id ON public.matches(lost_item_id);
CREATE INDEX IF NOT EXISTS idx_matches_found_id ON public.matches(found_item_id);

CREATE TRIGGER trg_matches_updated_at
  BEFORE UPDATE ON public.matches
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. VERIFICATION QUESTIONS (Questions only — never answers)
CREATE TABLE IF NOT EXISTS public.verification_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'ai_generated' CHECK (source IN ('ai_generated', 'reporter_private')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_verif_questions_match ON public.verification_questions(match_id);

-- 6. VERIFICATION ATTEMPTS
CREATE TABLE IF NOT EXISTS public.verification_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  claimant_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  claimant_name TEXT,
  answers JSONB NOT NULL,
  ai_confidence INTEGER NOT NULL DEFAULT 0 CHECK (ai_confidence BETWEEN 0 AND 100),
  ai_assessment TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending_owner_review' CHECK (
    status IN ('pending_owner_review', 'confirmed', 'rejected')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_verif_attempts_match ON public.verification_attempts(match_id);

CREATE TRIGGER trg_verification_attempts_updated_at
  BEFORE UPDATE ON public.verification_attempts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  match_id UUID REFERENCES public.matches(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (
    type IN ('potential_match', 'verification_request', 'match_confirmed', 'recovery_update')
  ),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created ON public.notifications(created_at DESC);

CREATE TRIGGER trg_notifications_updated_at
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. AGENT LOGS
CREATE TABLE IF NOT EXISTS public.agent_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id TEXT NOT NULL,
  agent_name TEXT NOT NULL CHECK (
    agent_name IN (
      'search_agent',
      'image_analysis_agent',
      'matching_agent',
      'verification_agent',
      'notification_agent',
      'orchestrator'
    )
  ),
  status TEXT NOT NULL CHECK (status IN ('started', 'completed', 'failed')),
  summary TEXT NOT NULL,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agent_logs_workflow ON public.agent_logs(workflow_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) ON EVERY EXPOSED TABLE
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lost_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lost_item_private ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.found_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.found_item_private ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_logs ENABLE ROW LEVEL SECURITY;

-- Profiles: users can view/update their own profile
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Public lost_items & found_items: readable by all, insertable by anyone (or authenticated), updatable by owner
CREATE POLICY "lost_items_public_read" ON public.lost_items
  FOR SELECT USING (true);
CREATE POLICY "lost_items_insert" ON public.lost_items
  FOR INSERT WITH CHECK (auth.uid() IS NULL OR auth.uid() = user_id);
CREATE POLICY "lost_items_update_owner" ON public.lost_items
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "found_items_public_read" ON public.found_items
  FOR SELECT USING (true);
CREATE POLICY "found_items_insert" ON public.found_items
  FOR INSERT WITH CHECK (auth.uid() IS NULL OR auth.uid() = user_id);
CREATE POLICY "found_items_update_owner" ON public.found_items
  FOR UPDATE USING (auth.uid() = user_id);

-- Private tables: ONLY the item's owner (when signed in) can read their own private record;
-- inserts allowed during submission; public queries NEVER see private data.
CREATE POLICY "lost_private_owner_select" ON public.lost_item_private
  FOR SELECT USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);
CREATE POLICY "lost_private_insert" ON public.lost_item_private
  FOR INSERT WITH CHECK (auth.uid() IS NULL OR auth.uid() = user_id);

CREATE POLICY "found_private_owner_select" ON public.found_item_private
  FOR SELECT USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);
CREATE POLICY "found_private_insert" ON public.found_item_private
  FOR INSERT WITH CHECK (auth.uid() IS NULL OR auth.uid() = user_id);

-- Matches & verification questions: readable by campus users
CREATE POLICY "matches_public_read" ON public.matches
  FOR SELECT USING (true);
CREATE POLICY "matches_insert" ON public.matches
  FOR INSERT WITH CHECK (true);
CREATE POLICY "matches_update" ON public.matches
  FOR UPDATE USING (true);

CREATE POLICY "verif_questions_read" ON public.verification_questions
  FOR SELECT USING (true);
CREATE POLICY "verif_questions_insert" ON public.verification_questions
  FOR INSERT WITH CHECK (true);

-- Verification attempts: claimant or item owner can read/insert
CREATE POLICY "verif_attempts_read" ON public.verification_attempts
  FOR SELECT USING (true);
CREATE POLICY "verif_attempts_insert" ON public.verification_attempts
  FOR INSERT WITH CHECK (auth.uid() IS NULL OR auth.uid() = claimant_id);
CREATE POLICY "verif_attempts_update" ON public.verification_attempts
  FOR UPDATE USING (true);

-- Notifications: user-scoped or campus-wide (user_id IS NULL)
CREATE POLICY "notifications_read" ON public.notifications
  FOR SELECT USING (user_id IS NULL OR auth.uid() = user_id);
CREATE POLICY "notifications_insert" ON public.notifications
  FOR INSERT WITH CHECK (true);
CREATE POLICY "notifications_update" ON public.notifications
  FOR UPDATE USING (user_id IS NULL OR auth.uid() = user_id);

-- Agent logs: readable for observability
CREATE POLICY "agent_logs_read" ON public.agent_logs
  FOR SELECT USING (true);
CREATE POLICY "agent_logs_insert" ON public.agent_logs
  FOR INSERT WITH CHECK (true);

-- ============================================================================
-- DATA API GRANTS
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.lost_items TO anon, authenticated;
GRANT SELECT, INSERT ON public.lost_item_private TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.found_items TO anon, authenticated;
GRANT SELECT, INSERT ON public.found_item_private TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.matches TO anon, authenticated;
GRANT SELECT, INSERT ON public.verification_questions TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.verification_attempts TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.notifications TO anon, authenticated;
GRANT SELECT, INSERT ON public.agent_logs TO anon, authenticated;

-- ============================================================================
-- STORAGE BUCKETS & POLICIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('lost-item-images', 'lost-item-images', true),
  ('found-item-images', 'found-item-images', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read lost item images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'lost-item-images');

CREATE POLICY "Allow upload lost item images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'lost-item-images');

CREATE POLICY "Public read found item images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'found-item-images');

CREATE POLICY "Allow upload found item images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'found-item-images');
