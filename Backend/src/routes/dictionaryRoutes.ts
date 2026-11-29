import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { Card } from '../types/models';

const router = Router();

export function resolveIsMastered(card: Pick<Card, 'is_mastered' | 'repetitions' | 'interval_days'>): boolean {
  if (typeof card.is_mastered === 'boolean') {
    return card.is_mastered;
  }
  return (card.repetitions || 0) >= 3 && (card.interval_days || 0) >= 7;
}

/**
 * GET /api/dictionary?search=&status=all|mastered|learning
 * Mengambil seluruh kosakata milik user lintas semua deck beserta nama & warna deck,
 * filter pencarian/status, serta ringkasan statistik penguasaan.
 */
router.get('/', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const search = String(req.query.search || '').trim().toLowerCase();
  const status = String(req.query.status || 'all').trim().toLowerCase();

  try {
    const [cardsRes, decksRes] = await Promise.all([
      supabaseAdmin
        .from('cards')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      supabaseAdmin
        .from('decks')
        .select('id, title, color_theme')
        .eq('user_id', userId),
    ]);

    if (cardsRes.error) {
      res.status(500).json({ error: cardsRes.error.message });
      return;
    }

    const deckMap = new Map<string, { title: string; color_theme: string }>();
    for (const d of decksRes.data || []) {
      deckMap.set(d.id, {
        title: d.title || 'Deck',
        color_theme: d.color_theme || 'violet',
      });
    }

    const allCards = ((cardsRes.data || []) as Card[]).map((card) => {
      const deckInfo = deckMap.get(card.deck_id);
      const isMastered = resolveIsMastered(card);
      return {
        ...card,
        is_mastered: isMastered,
        deck_title: deckInfo?.title || 'Tanpa Deck',
        deck_color: deckInfo?.color_theme || 'violet',
      };
    });

    const totalWords = allCards.length;
    const masteredCount = allCards.filter((c) => c.is_mastered).length;
    const learningCount = totalWords - masteredCount;

    const filtered = allCards.filter((card) => {
      if (status === 'mastered' && !card.is_mastered) return false;
      if (status === 'learning' && card.is_mastered) return false;

      if (search) {
        const matchWord = card.word.toLowerCase().includes(search);
        const matchMeaning = card.meaning_id.toLowerCase().includes(search);
        const matchDeck = card.deck_title.toLowerCase().includes(search);
        if (!matchWord && !matchMeaning && !matchDeck) return false;
      }

      return true;
    });

    res.json({
      cards: filtered,
      stats: {
        total_words: totalWords,
        mastered_count: masteredCount,
        learning_count: learningCount,
      },
    });
  } catch (error) {
    console.error('[GET /api/dictionary] Error:', error);
    res.status(500).json({ error: 'Gagal memuat kamus pribadi.' });
  }
});

export default router;
