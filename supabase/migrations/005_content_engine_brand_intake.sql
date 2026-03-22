-- Add persisted brand intake inputs so Brand Brain can be regenerated reliably.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Brands: persist intake JSON
ALTER TABLE public.brands
  ADD COLUMN IF NOT EXISTS intake_json JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Keep brands.updated_at current
DROP TRIGGER IF EXISTS trg_brands_updated_at ON public.brands;
CREATE TRIGGER trg_brands_updated_at
  BEFORE UPDATE ON public.brands
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

