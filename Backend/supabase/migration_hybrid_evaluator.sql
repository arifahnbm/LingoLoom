-- ============================================================================
-- LingoLoop — Migrasi Hybrid Evaluator 2 Lapis + Self-Learning (Idempotent)
-- ============================================================================

-- 1. Tambahkan kolom `accepted_meanings_id` pada tabel `cards`
ALTER TABLE public.cards
  ADD COLUMN IF NOT EXISTS accepted_meanings_id JSONB NOT NULL DEFAULT '[]'::JSONB;

-- 2. Tambahkan kolom `accepted_meanings_id` pada tabel `vocab_cache`
ALTER TABLE public.vocab_cache
  ADD COLUMN IF NOT EXISTS accepted_meanings_id JSONB NOT NULL DEFAULT '[]'::JSONB;

-- 3. Perbarui constraint `ai_usage_logs.feature` agar mendukung 'evaluate_answer'
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'ai_usage_logs'
  ) THEN
    ALTER TABLE public.ai_usage_logs
      DROP CONSTRAINT IF EXISTS ai_usage_logs_feature_check;
    ALTER TABLE public.ai_usage_logs
      ADD CONSTRAINT ai_usage_logs_feature_check
      CHECK (feature IN ('auto_fill', 'micro_story', 'evaluate_answer'));
  END IF;
END;
$$;

-- 4. Reload schema cache PostgREST Supabase
NOTIFY pgrst, 'reload schema';
