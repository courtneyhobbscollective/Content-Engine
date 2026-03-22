-- Content Engine Phase 1 hardening:
-- Make pillars/ideas strongly structured and queryable (not vague JSON blobs).
-- Add workflow metadata (workflow_key/version), lifecycle status, timestamps, and created_by.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- updated_at helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------
-- BRAND BRAINS: add operational metadata
-- ---------------------------------------------
ALTER TABLE public.brand_brains
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS workflow_key TEXT,
  ADD COLUMN IF NOT EXISTS workflow_version INT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

DROP TRIGGER IF EXISTS trg_brand_brains_updated_at ON public.brand_brains;
CREATE TRIGGER trg_brand_brains_updated_at
  BEFORE UPDATE ON public.brand_brains
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------
-- STRATEGIES: add operational metadata + queryable fields
-- ---------------------------------------------
ALTER TABLE public.strategies
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS workflow_key TEXT,
  ADD COLUMN IF NOT EXISTS workflow_version INT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS primary_goal TEXT,
  ADD COLUMN IF NOT EXISTS primary_platform TEXT,
  ADD COLUMN IF NOT EXISTS posts_per_week INT;

DROP TRIGGER IF EXISTS trg_strategies_updated_at ON public.strategies;
CREATE TRIGGER trg_strategies_updated_at
  BEFORE UPDATE ON public.strategies
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------
-- CONTENT PILLARS: add structured lifecycle fields
-- ---------------------------------------------
ALTER TABLE public.content_pillars
  ADD COLUMN IF NOT EXISTS platform TEXT NOT NULL DEFAULT 'all',
  ADD COLUMN IF NOT EXISTS funnel_stage TEXT NOT NULL DEFAULT 'awareness',
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'generated',
  ADD COLUMN IF NOT EXISTS generation_source TEXT NOT NULL DEFAULT 'ai',
  ADD COLUMN IF NOT EXISTS workflow_key TEXT,
  ADD COLUMN IF NOT EXISTS workflow_version INT,
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- Platform/status/funnel constraints (idempotent via separate blocks)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'content_pillars_platform_check'
  ) THEN
    ALTER TABLE public.content_pillars
      ADD CONSTRAINT content_pillars_platform_check
      CHECK (platform IN ('linkedin','instagram','twitter','substack','all'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'content_pillars_funnel_stage_check'
  ) THEN
    ALTER TABLE public.content_pillars
      ADD CONSTRAINT content_pillars_funnel_stage_check
      CHECK (funnel_stage IN ('awareness','consideration','conversion','retention'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'content_pillars_status_check'
  ) THEN
    ALTER TABLE public.content_pillars
      ADD CONSTRAINT content_pillars_status_check
      CHECK (status IN ('generated','draft','active','archived'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'content_pillars_generation_source_check'
  ) THEN
    ALTER TABLE public.content_pillars
      ADD CONSTRAINT content_pillars_generation_source_check
      CHECK (generation_source IN ('ai','user'));
  END IF;
END $$;

DROP TRIGGER IF EXISTS trg_content_pillars_updated_at ON public.content_pillars;
CREATE TRIGGER trg_content_pillars_updated_at
  BEFORE UPDATE ON public.content_pillars
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------
-- CONTENT IDEAS: rename json -> details_json and add structured fields
-- ---------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'content_ideas' AND column_name = 'json'
  ) THEN
    ALTER TABLE public.content_ideas RENAME COLUMN json TO details_json;
  END IF;
END $$;

ALTER TABLE public.content_ideas
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS platform TEXT NOT NULL DEFAULT 'all',
  ADD COLUMN IF NOT EXISTS funnel_stage TEXT NOT NULL DEFAULT 'awareness',
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'generated',
  ADD COLUMN IF NOT EXISTS generation_source TEXT NOT NULL DEFAULT 'ai',
  ADD COLUMN IF NOT EXISTS workflow_key TEXT,
  ADD COLUMN IF NOT EXISTS workflow_version INT,
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- Make month_label required for queryability
ALTER TABLE public.content_ideas ALTER COLUMN month_label SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'content_ideas_platform_check'
  ) THEN
    ALTER TABLE public.content_ideas
      ADD CONSTRAINT content_ideas_platform_check
      CHECK (platform IN ('linkedin','instagram','twitter','substack','all'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'content_ideas_funnel_stage_check'
  ) THEN
    ALTER TABLE public.content_ideas
      ADD CONSTRAINT content_ideas_funnel_stage_check
      CHECK (funnel_stage IN ('awareness','consideration','conversion','retention'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'content_ideas_status_check'
  ) THEN
    ALTER TABLE public.content_ideas
      ADD CONSTRAINT content_ideas_status_check
      CHECK (status IN ('generated','draft','active','archived'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'content_ideas_generation_source_check'
  ) THEN
    ALTER TABLE public.content_ideas
      ADD CONSTRAINT content_ideas_generation_source_check
      CHECK (generation_source IN ('ai','user'));
  END IF;
END $$;

DROP TRIGGER IF EXISTS trg_content_ideas_updated_at ON public.content_ideas;
CREATE TRIGGER trg_content_ideas_updated_at
  BEFORE UPDATE ON public.content_ideas
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

