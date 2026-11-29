ALTER TABLE public.ai_evaluations
  ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.ai_evaluations.translations IS 'Localized evaluation text keyed by app language: en, ru, kz. Numeric scores and classifications remain shared.';