-- Collective Content Engine: schema and RLS
-- Run in Supabase SQL Editor

-- 1) workspaces
CREATE TABLE IF NOT EXISTS public.workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2) workspace_members (user_id references auth.users)
CREATE TABLE IF NOT EXISTS public.workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member',
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(workspace_id, user_id)
);

-- 3) brand_packs
CREATE TABLE IF NOT EXISTS public.brand_packs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  json JSONB NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4) content_plans (config per workspace)
CREATE TABLE IF NOT EXISTS public.content_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  json JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(workspace_id)
);

-- 5) essays
CREATE TABLE IF NOT EXISTS public.essays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  text TEXT NOT NULL,
  month_label TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 6) generations
CREATE TABLE IF NOT EXISTS public.generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('proactive', 'reactive')),
  input_ref_id UUID,
  output_json JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 7) posts
CREATE TABLE IF NOT EXISTS public.posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  generation_id UUID REFERENCES public.generations(id) ON DELETE SET NULL,
  platform TEXT NOT NULL,
  asset_type TEXT NOT NULL,
  hook TEXT,
  caption TEXT NOT NULL,
  hashtags_json JSONB DEFAULT '[]',
  source_section TEXT,
  confidence_score INT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  edited_caption TEXT,
  pillar TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for RLS and lookups
CREATE INDEX IF NOT EXISTS idx_workspace_members_user ON public.workspace_members(user_id);
CREATE INDEX IF NOT EXISTS idx_workspace_members_workspace ON public.workspace_members(workspace_id);
CREATE INDEX IF NOT EXISTS idx_brand_packs_workspace ON public.brand_packs(workspace_id);
CREATE INDEX IF NOT EXISTS idx_content_plans_workspace ON public.content_plans(workspace_id);
CREATE INDEX IF NOT EXISTS idx_essays_workspace ON public.essays(workspace_id);
CREATE INDEX IF NOT EXISTS idx_generations_workspace ON public.generations(workspace_id);
CREATE INDEX IF NOT EXISTS idx_posts_workspace ON public.posts(workspace_id);
CREATE INDEX IF NOT EXISTS idx_posts_generation ON public.posts(generation_id);

-- RLS: helper to get user's workspace IDs
CREATE OR REPLACE FUNCTION public.user_workspace_ids(uid UUID)
RETURNS SETOF UUID AS $$
  SELECT workspace_id FROM public.workspace_members WHERE user_id = uid;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- RLS enable
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.essays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

-- workspaces: select only if user is member
CREATE POLICY workspaces_select ON public.workspaces
  FOR SELECT USING (id IN (SELECT public.user_workspace_ids(auth.uid())));

-- workspace_members
CREATE POLICY workspace_members_select ON public.workspace_members
  FOR SELECT USING (user_id = auth.uid() OR workspace_id IN (SELECT public.user_workspace_ids(auth.uid())));
CREATE POLICY workspace_members_insert ON public.workspace_members
  FOR INSERT WITH CHECK (true);
CREATE POLICY workspace_members_update ON public.workspace_members
  FOR UPDATE USING (user_id = auth.uid() OR workspace_id IN (SELECT public.user_workspace_ids(auth.uid())));

-- brand_packs
CREATE POLICY brand_packs_all ON public.brand_packs
  FOR ALL USING (workspace_id IN (SELECT public.user_workspace_ids(auth.uid())));

-- content_plans
CREATE POLICY content_plans_all ON public.content_plans
  FOR ALL USING (workspace_id IN (SELECT public.user_workspace_ids(auth.uid())));

-- essays
CREATE POLICY essays_all ON public.essays
  FOR ALL USING (workspace_id IN (SELECT public.user_workspace_ids(auth.uid())));

-- generations
CREATE POLICY generations_all ON public.generations
  FOR ALL USING (workspace_id IN (SELECT public.user_workspace_ids(auth.uid())));

-- posts
CREATE POLICY posts_all ON public.posts
  FOR ALL USING (workspace_id IN (SELECT public.user_workspace_ids(auth.uid())));

-- Seed default workspace "Interregnum" (run once; id can be referenced in seed)
INSERT INTO public.workspaces (id, name) VALUES ('a0000000-0000-0000-0000-000000000001', 'Interregnum')
ON CONFLICT (id) DO NOTHING;

-- Note: Assign first user to Interregnum via app logic on first login (see lib/workspace.ts)
