-- ============================================================================
-- LingoLoop — Migrasi Dictionary & Typing Active Recall (Idempotent)
-- ============================================================================

-- 1. Pastikan kolom `is_mastered` tersedia pada tabel `cards`
ALTER TABLE public.cards
  ADD COLUMN IF NOT EXISTS is_mastered BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_cards_user_mastered
  ON public.cards(user_id, is_mastered);

-- 2. Sinkronisasi awal: tandai kartu lama yang sudah kuat hafalannya sebagai Mastered
UPDATE public.cards
SET is_mastered = TRUE
WHERE repetitions >= 3
  AND interval_days >= 7
  AND is_mastered = FALSE;

-- 3. Reload schema cache PostgREST Supabase agar kolom baru langsung terbaca
NOTIFY pgrst, 'reload schema';
