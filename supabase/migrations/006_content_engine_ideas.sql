-- Content Engine Ideas Slice:
-- - Adds parent idea batch entity for versioning/regeneration lineage
-- - Adds strongly-structured content_ideas columns for strict Zod + future scheduling/approvals/analytics

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- updated_at helper (idempotent)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------
-- Idea batches (parent entity for versioning)
-- ---------------------------------------------
CREATE TABLE IF NOT EXISTS public.content_idea_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  strategy_id UUID NOT NULL REFERENCES public.strategies(id) ON DELETE CASCADE,
  workflow_key TEXT NOT NULL DEFAULT 'ideas.generate_v1',
  workflow_version INT NOT NULL DEFAULT 1,
  ai_run_id UUID REFERENCES public.ai_runs(id) ON DELETE SET NULL,

  planning_period_type TEXT NOT NULL DEFAULT 'month' CHECK (planning_period_type IN ('month', 'campaign')),
  planning_period_label TEXT NOT NULL,
  version INT NOT NULL DEFAULT 1,

  status TEXT NOT NULL DEFAULT 'generated' CHECK (status IN ('generated', 'active', 'archived')),

  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_content_idea_batches_brand ON public.content_idea_batches(brand_id);
CREATE INDEX IF NOT EXISTS idx_content_idea_batches_strategy ON public.content_idea_batches(strategy_id);
CREATE INDEX IF NOT EXISTS idx_content_idea_batches_period ON public.content_idea_batches(planning_period_type, planning_period_label);

DROP TRIGGER IF EXISTS trg_content_idea_batches_updated_at ON public.content_idea_batches;
CREATE TRIGGER trg_content_idea_batches_updated_at
  BEFORE UPDATE ON public.content_idea_batches
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.content_idea_batches ENABLE ROW LEVEL SECURITY;

CREATE POLICY content_idea_batches_all ON public.content_idea_batches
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

-- ---------------------------------------------
-- Content ideas: add structured fields
-- ---------------------------------------------
ALTER TABLE public.content_ideas
  ADD COLUMN IF NOT EXISTS batch_id UUID REFERENCES public.content_idea_batches(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS pillar_title TEXT,
  ADD COLUMN IF NOT EXISTS hook TEXT,
  ADD COLUMN IF NOT EXISTS brief TEXT,
  ADD COLUMN IF NOT EXISTS content_type TEXT,
  ADD COLUMN IF NOT EXISTS call_to_action TEXT,
  ADD COLUMN IF NOT EXISTS source_strategy_id UUID REFERENCES public.strategies(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS planning_period_type TEXT NOT NULL DEFAULT 'month';

DROP TRIGGER IF EXISTS trg_content_ideas_updated_at ON public.content_ideas;
CREATE TRIGGER trg_content_ideas_updated_at
  BEFORE UPDATE ON public.content_ideas
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'content_ideas_planning_period_type_check'
  ) THEN
    ALTER TABLE public.content_ideas
      ADD CONSTRAINT content_ideas_planning_period_type_check
      CHECK (planning_period_type IN ('month', 'campaign'));
  END IF;
END $$;

