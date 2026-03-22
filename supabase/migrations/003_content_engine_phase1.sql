-- Content Engine for Collective: Phase 1 MVP schema (brands + AI assets)
-- Safe to run alongside existing tables.
-- This migration focuses on: workspaces → brands → sources/docs → generated assets → chats/messages

-- Extensions (gen_random_uuid)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------
-- Enums (kept as text+checks for flexibility)
-- ---------------------------------------------

-- 1) brands (a workspace can have many brands)
CREATE TABLE IF NOT EXISTS public.brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  industry TEXT,
  country TEXT DEFAULT 'GB',
  timezone TEXT DEFAULT 'Europe/London',
  primary_language TEXT DEFAULT 'en-GB',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_brands_workspace ON public.brands(workspace_id);

-- 2) brand_sources (URLs + socials entered by user; later usable by crawlers/integrations)
CREATE TABLE IF NOT EXISTS public.brand_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('website', 'social')),
  label TEXT,
  url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_brand_sources_brand ON public.brand_sources(brand_id);

-- 3) brand_documents (metadata for files stored in Supabase Storage)
-- Store the storage path, checksum, and basic extraction fields for Phase 2+ ingestion.
CREATE TABLE IF NOT EXISTS public.brand_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  storage_bucket TEXT NOT NULL DEFAULT 'brand-docs',
  storage_path TEXT NOT NULL,
  original_filename TEXT,
  mime_type TEXT,
  size_bytes BIGINT,
  sha256 TEXT,
  extraction_status TEXT NOT NULL DEFAULT 'pending' CHECK (extraction_status IN ('pending', 'processing', 'succeeded', 'failed')),
  extracted_text TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_brand_documents_brand ON public.brand_documents(brand_id);

-- 4) ai_runs (workflow run tracking; future-ready for background jobs & observability)
CREATE TABLE IF NOT EXISTS public.ai_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  brand_id UUID REFERENCES public.brands(id) ON DELETE CASCADE,
  workflow_key TEXT NOT NULL, -- e.g. 'brand_brain.synth_v1'
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'succeeded', 'failed', 'cancelled')),
  input_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  output_json JSONB,
  error_json JSONB,
  model TEXT,
  tokens_prompt INT,
  tokens_completion INT,
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_runs_workspace ON public.ai_runs(workspace_id);
CREATE INDEX IF NOT EXISTS idx_ai_runs_brand ON public.ai_runs(brand_id);
CREATE INDEX IF NOT EXISTS idx_ai_runs_workflow_key ON public.ai_runs(workflow_key);

-- 5) brand_brains (structured synthesis stored for reuse across workflows + chat)
CREATE TABLE IF NOT EXISTS public.brand_brains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  ai_run_id UUID REFERENCES public.ai_runs(id) ON DELETE SET NULL,
  version INT NOT NULL DEFAULT 1,
  json JSONB NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_brand_brains_brand ON public.brand_brains(brand_id);
CREATE INDEX IF NOT EXISTS idx_brand_brains_active ON public.brand_brains(brand_id, is_active) WHERE is_active = true;

-- 6) strategies (content strategy derived from brand brain)
CREATE TABLE IF NOT EXISTS public.strategies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  ai_run_id UUID REFERENCES public.ai_runs(id) ON DELETE SET NULL,
  version INT NOT NULL DEFAULT 1,
  json JSONB NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_strategies_brand ON public.strategies(brand_id);
CREATE INDEX IF NOT EXISTS idx_strategies_active ON public.strategies(brand_id, is_active) WHERE is_active = true;

-- 7) content_pillars (can be AI-generated; stored in relational form for easy querying)
CREATE TABLE IF NOT EXISTS public.content_pillars (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  ai_run_id UUID REFERENCES public.ai_runs(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  ordering INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_content_pillars_brand ON public.content_pillars(brand_id);

-- 8) content_ideas (monthly ideas; later can attach scheduling/publishing objects)
CREATE TABLE IF NOT EXISTS public.content_ideas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  pillar_id UUID REFERENCES public.content_pillars(id) ON DELETE SET NULL,
  ai_run_id UUID REFERENCES public.ai_runs(id) ON DELETE SET NULL,
  month_label TEXT, -- e.g. 'March 2026'
  title TEXT NOT NULL,
  angle TEXT,
  format TEXT, -- e.g. 'linkedin_post', 'carousel', 'blog_outline'
  channel TEXT, -- e.g. 'linkedin'
  priority INT,
  json JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_content_ideas_brand ON public.content_ideas(brand_id);
CREATE INDEX IF NOT EXISTS idx_content_ideas_pillar ON public.content_ideas(pillar_id);

-- 9) chats + chat_messages (brand-aware assistant)
CREATE TABLE IF NOT EXISTS public.chats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  title TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_chats_workspace ON public.chats(workspace_id);
CREATE INDEX IF NOT EXISTS idx_chats_brand ON public.chats(brand_id);

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id UUID NOT NULL REFERENCES public.chats(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_chat ON public.chat_messages(chat_id);

-- ---------------------------------------------
-- RLS
-- ---------------------------------------------
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_brains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strategies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_pillars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- Brands: accessible if user belongs to the brand's workspace
CREATE POLICY brands_all ON public.brands
  FOR ALL
  USING (workspace_id IN (SELECT public.user_workspace_ids(auth.uid())))
  WITH CHECK (workspace_id IN (SELECT public.user_workspace_ids(auth.uid())));

-- Brand sources/docs: accessible via brand's workspace
CREATE POLICY brand_sources_all ON public.brand_sources
  FOR ALL
  USING (
    brand_id IN (
      SELECT b.id FROM public.brands b
      WHERE b.workspace_id IN (SELECT public.user_workspace_ids(auth.uid()))
    )
  )
  WITH CHECK (
    brand_id IN (
      SELECT b.id FROM public.brands b
      WHERE b.workspace_id IN (SELECT public.user_workspace_ids(auth.uid()))
    )
  );

CREATE POLICY brand_documents_all ON public.brand_documents
  FOR ALL
  USING (
    brand_id IN (
      SELECT b.id FROM public.brands b
      WHERE b.workspace_id IN (SELECT public.user_workspace_ids(auth.uid()))
    )
  )
  WITH CHECK (
    brand_id IN (
      SELECT b.id FROM public.brands b
      WHERE b.workspace_id IN (SELECT public.user_workspace_ids(auth.uid()))
    )
  );

-- AI runs: scoped to workspace membership
CREATE POLICY ai_runs_all ON public.ai_runs
  FOR ALL
  USING (workspace_id IN (SELECT public.user_workspace_ids(auth.uid())))
  WITH CHECK (workspace_id IN (SELECT public.user_workspace_ids(auth.uid())));

-- Brand brains/strategies/pillars/ideas: via brand workspace
CREATE POLICY brand_brains_all ON public.brand_brains
  FOR ALL
  USING (
    brand_id IN (
      SELECT b.id FROM public.brands b
      WHERE b.workspace_id IN (SELECT public.user_workspace_ids(auth.uid()))
    )
  )
  WITH CHECK (
    brand_id IN (
      SELECT b.id FROM public.brands b
      WHERE b.workspace_id IN (SELECT public.user_workspace_ids(auth.uid()))
    )
  );

CREATE POLICY strategies_all ON public.strategies
  FOR ALL
  USING (
    brand_id IN (
      SELECT b.id FROM public.brands b
      WHERE b.workspace_id IN (SELECT public.user_workspace_ids(auth.uid()))
    )
  )
  WITH CHECK (
    brand_id IN (
      SELECT b.id FROM public.brands b
      WHERE b.workspace_id IN (SELECT public.user_workspace_ids(auth.uid()))
    )
  );

CREATE POLICY content_pillars_all ON public.content_pillars
  FOR ALL
  USING (
    brand_id IN (
      SELECT b.id FROM public.brands b
      WHERE b.workspace_id IN (SELECT public.user_workspace_ids(auth.uid()))
    )
  )
  WITH CHECK (
    brand_id IN (
      SELECT b.id FROM public.brands b
      WHERE b.workspace_id IN (SELECT public.user_workspace_ids(auth.uid()))
    )
  );

CREATE POLICY content_ideas_all ON public.content_ideas
  FOR ALL
  USING (
    brand_id IN (
      SELECT b.id FROM public.brands b
      WHERE b.workspace_id IN (SELECT public.user_workspace_ids(auth.uid()))
    )
  )
  WITH CHECK (
    brand_id IN (
      SELECT b.id FROM public.brands b
      WHERE b.workspace_id IN (SELECT public.user_workspace_ids(auth.uid()))
    )
  );

-- Chats: scoped to workspace membership
CREATE POLICY chats_all ON public.chats
  FOR ALL
  USING (workspace_id IN (SELECT public.user_workspace_ids(auth.uid())))
  WITH CHECK (workspace_id IN (SELECT public.user_workspace_ids(auth.uid())));

-- Chat messages: accessible via chat's workspace (through chats table)
CREATE POLICY chat_messages_all ON public.chat_messages
  FOR ALL
  USING (
    chat_id IN (
      SELECT c.id FROM public.chats c
      WHERE c.workspace_id IN (SELECT public.user_workspace_ids(auth.uid()))
    )
  )
  WITH CHECK (
    chat_id IN (
      SELECT c.id FROM public.chats c
      WHERE c.workspace_id IN (SELECT public.user_workspace_ids(auth.uid()))
    )
  );

