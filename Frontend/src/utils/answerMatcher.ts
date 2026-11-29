export type AnswerEvaluationStatus = 'exact' | 'typo' | 'wrong';

export interface AnswerEvaluationResult {
  status: AnswerEvaluationStatus;
  matchedTarget?: string;
}

/**
 * Menormalkan teks jawaban:
 * - hapus teks di dalam tanda kurung (misal "(informal)", "(kata benda)")
 * - ubah ke huruf kecil (lowercase)
 * - hapus tanda baca non-esensial
 * - rapikan spasi berlebih & trim
 */
export function normalizeAnswer(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, ' ')
    .toLowerCase()
    .replace(/[.,!?;:"'[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Menghitung Levenshtein Distance antara dua string.
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j++) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    const charA = a[i - 1];

    for (let j = 1; j <= b.length; j++) {
      const cost = charA === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1, // hapus
        curr[j - 1] + 1, // sisip
        prev[j - 1] + cost // ganti
      );
    }

    for (let j = 0; j <= b.length; j++) {
      prev[j] = curr[j];
    }
  }

  return prev[b.length];
}

/**
 * Lapis 1 — Evaluator Lokal (0 ms):
 * - Bersihkan catatan dalam tanda kurung & tanda baca non-esensial
 * - Pecah `correctMeaning` dengan pemisah koma (,), titik koma (;), garis miring (/),
 *   dan kata hubung `\batau\b`
 * - Gabungkan dengan `acceptedMeanings` (sinonim resmi & hasil Self-Learning)
 * - Toleransi typo Levenshtein:
 *   - target 4–7 huruf -> jarak === 1
 *   - target >= 8 huruf -> jarak <= 2
 */
export function evaluateAnswer(
  userInput: string,
  correctMeaning: string,
  acceptedMeanings: string[] = []
): AnswerEvaluationResult {
  const normalizedInput = normalizeAnswer(userInput);
  if (!normalizedInput) {
    return { status: 'wrong' };
  }

  // Hapus teks dalam tanda kurung terlebih dahulu sebelum memecah pemisah multi-arti
  const withoutParens = correctMeaning.replace(/\([^)]*\)/g, ' ');
  const rawParts = withoutParens
    .split(/\s*(?:[,;/]|\batau\b)\s*/i)
    .map((part) => part.trim())
    .filter(Boolean);

  const candidates: Array<{ display: string; normalized: string }> = [];
  const seen = new Set<string>();

  const addCandidate = (rawDisplay: string) => {
    const cleanDisplay = rawDisplay.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    const norm = normalizeAnswer(rawDisplay);
    if (norm && !seen.has(norm)) {
      seen.add(norm);
      candidates.push({ display: cleanDisplay || norm, normalized: norm });
    }
  };

  for (const part of rawParts) {
    addCandidate(part);
  }

  // Sertakan seluruh arti penuh (tanpa kurung) jika user mengetik frasa lengkapnya
  addCandidate(withoutParens);

  // Gabungkan seluruh sinonim di acceptedMeanings (hilangkan duplikat)
  for (const accepted of acceptedMeanings || []) {
    if (typeof accepted === 'string' && accepted.trim()) {
      addCandidate(accepted);
    }
  }

  // 1. Cek Exact Match
  for (const candidate of candidates) {
    if (normalizedInput === candidate.normalized) {
      return {
        status: 'exact',
        matchedTarget: candidate.display,
      };
    }
  }

  // 2. Cek Typo Tolerance berdasarkan panjang target (Levenshtein Distance)
  let bestTypoMatch: { display: string; distance: number } | null = null;

  for (const candidate of candidates) {
    const targetLen = candidate.normalized.length;
    const maxAllowedDistance =
      targetLen >= 8 ? 2 : targetLen >= 4 ? 1 : 0;

    if (maxAllowedDistance === 0) continue;

    const dist = levenshteinDistance(normalizedInput, candidate.normalized);
    if (dist <= maxAllowedDistance) {
      if (!bestTypoMatch || dist < bestTypoMatch.distance) {
        bestTypoMatch = { display: candidate.display, distance: dist };
      }
    }
  }

  if (bestTypoMatch) {
    return {
      status: 'typo',
      matchedTarget: bestTypoMatch.display,
    };
  }

  // 3. Wrong
  return {
    status: 'wrong',
    matchedTarget: candidates[0]?.display || correctMeaning.trim(),
  };
}
