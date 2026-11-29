'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  Check,
  CheckCircle2,
  Eye,
  Flame,
  Loader2,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import { TactileButton } from '@/components/ui/TactileButton';
import { lingoloopApi } from '@/lib/api';
import { renderHighlightedSentence } from '@/lib/highlight';
import { speakEnglish, stopSpeaking } from '@/lib/speech';
import {
  AnswerEvaluationResult,
  evaluateAnswer,
} from '@/utils/answerMatcher';
import { Flashcard, RecallMode, SpeechAccent } from '@/types/lingoloop';

interface TypingRecallSessionProps {
  title: string;
  mode: RecallMode;
  initialCards: Flashcard[];
  backHref: string;
  backLabel: string;
  emptyTitle?: string;
  emptyDescription?: string;
  onRetryAll?: () => void;
}

type FeedbackKind =
  | 'exact'
  | 'synonym'
  | 'typo'
  | 'wrong'
  | 'revealed'
  | 'override_passed';

interface FeedbackState {
  kind: FeedbackKind;
  matchedTarget?: string;
  reasonId?: string;
  demotedToDaily: boolean;
  wasFailedBeforeThisTurn: boolean;
}

export function TypingRecallSession({
  title,
  mode,
  initialCards,
  backHref,
  backLabel,
  emptyTitle = 'Tidak Ada Kartu untuk Diulas Saat Ini',
  emptyDescription = 'Semua jadwal belajarmu sudah tuntas atau belum ada kartu yang cocok dengan filter ini.',
  onRetryAll,
}: TypingRecallSessionProps) {
  const [queue, setQueue] = useState<Flashcard[]>(initialCards);
  const [totalUnique] = useState<number>(initialCards.length);
  const [completedIds, setCompletedIds] = useState<Set<string>>(() => new Set());
  const [failedIds, setFailedIds] = useState<Set<string>>(() => new Set());
  const [demotedCount, setDemotedCount] = useState(0);

  const [userInput, setUserInput] = useState('');
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [evaluatingAi, setEvaluatingAi] = useState(false);
  const [overriding, setOverriding] = useState(false);
  const [accent, setAccent] = useState<SpeechAccent>('en-US');
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [latestStreak, setLatestStreak] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [isCompleted, setIsCompleted] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  const currentCard = queue[0] || null;
  const isRetryCard = Boolean(currentCard && failedIds.has(currentCard.id));

  // Auto-focus input setiap kartu baru muncul
  useEffect(() => {
    if (!feedback && currentCard && !isCompleted) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [currentCard, feedback, isCompleted]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const triggerCelebration = useCallback(() => {
    confetti({
      particleCount: 95,
      spread: 75,
      origin: { y: 0.6 },
      colors: ['#7C3AED', '#4F46E5', '#2563EB', '#38BDF8'],
    });
    setTimeout(() => {
      confetti({
        particleCount: 55,
        angle: 60,
        spread: 55,
        origin: { x: 0.15, y: 0.65 },
        colors: ['#7C3AED', '#2563EB'],
      });
      confetti({
        particleCount: 55,
        angle: 120,
        spread: 55,
        origin: { x: 0.85, y: 0.65 },
        colors: ['#4F46E5', '#38BDF8'],
      });
    }, 240);
  }, []);

  const playAudio = (text: string, key: string, useCardAudio = false) => {
    speakEnglish(text, {
      accent,
      audioUrl: useCardAudio ? currentCard?.audio_url : null,
      onStart: () => setSpeakingKey(key),
      onEnd: () => setSpeakingKey(null),
      onError: () => setSpeakingKey(null),
    });
  };

  const updateLocalCardAcceptedMeanings = useCallback(
    (cardId: string, updatedMeanings: string[]) => {
      setQueue((prev) =>
        prev.map((item) =>
          item.id === cardId
            ? { ...item, accepted_meanings_id: updatedMeanings }
            : item
        )
      );
    },
    []
  );

  const submitPassToBackend = useCallback(
    async (card: Flashcard, hadFailedBefore: boolean) => {
      try {
        const res = await lingoloopApi.submitRecallResult(card.id, {
          mode,
          had_failed_in_session: hadFailedBefore,
          is_final_pass: true,
        });
        setLatestStreak(res.streak_count);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Gagal menyimpan progres kartu ke server.'
        );
      }
    },
    [mode]
  );

  const handleFailure = useCallback(
    async (kind: 'wrong' | 'revealed', matchedTarget?: string, reasonId?: string) => {
      if (!currentCard) return;
      setSubmitting(true);
      setError('');

      const wasMastered = Boolean(currentCard.is_mastered);
      const alreadyFailed = failedIds.has(currentCard.id);

      setFailedIds((prev) => {
        const next = new Set(prev);
        next.add(currentCard.id);
        return next;
      });

      let demotedNow = false;

      if (wasMastered && !alreadyFailed) {
        demotedNow = true;
        setDemotedCount((prev) => prev + 1);
        try {
          const res = await lingoloopApi.submitRecallResult(currentCard.id, {
            mode,
            had_failed_in_session: true,
            is_final_pass: false,
          });
          setLatestStreak(res.streak_count);
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : 'Gagal melaporkan demotion kartu ke server.'
          );
        }
      }

      setFeedback({
        kind,
        matchedTarget,
        reasonId,
        demotedToDaily: demotedNow || (wasMastered && alreadyFailed),
        wasFailedBeforeThisTurn: alreadyFailed,
      });
      setSubmitting(false);
    },
    [currentCard, failedIds, mode]
  );

  /**
   * Alur Hybrid Evaluator 2 Lapis:
   * - Lapis 1 (0 ms): evaluateAnswer lokal (termasuk accepted_meanings_id)
   * - Lapis 2 (AI Semantic Judge): hanya dipanggil jika Lapis 1 'wrong' & input >= 3 huruf
   */
  const handleCheckAnswer = useCallback(
    async (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (!currentCard || feedback || submitting || evaluatingAi) return;

      const trimmed = userInput.trim();
      if (!trimmed) {
        inputRef.current?.focus();
        return;
      }

      const hadFailedBefore = failedIds.has(currentCard.id);

      // LAPIS 1: Evaluator Lokal (0 ms)
      const localEval: AnswerEvaluationResult = evaluateAnswer(
        trimmed,
        currentCard.meaning_id,
        currentCard.accepted_meanings_id || []
      );

      if (localEval.status === 'exact' || localEval.status === 'typo') {
        setSubmitting(true);
        setError('');
        await submitPassToBackend(currentCard, hadFailedBefore);
        setSubmitting(false);
        setFeedback({
          kind: localEval.status,
          matchedTarget: localEval.matchedTarget,
          demotedToDaily: false,
          wasFailedBeforeThisTurn: hadFailedBefore,
        });
        return;
      }

      // Filter Anti-Boros: input < 3 huruf langsung dianggap salah tanpa memanggil AI
      if (trimmed.length < 3) {
        await handleFailure('wrong', localEval.matchedTarget);
        return;
      }

      // LAPIS 2: AI Semantic Judge + Self-Learning
      setEvaluatingAi(true);
      setError('');

      try {
        const aiEval = await lingoloopApi.evaluateCardAnswer(currentCard.id, trimmed);

        if (
          Array.isArray(aiEval.updated_accepted_meanings) &&
          aiEval.updated_accepted_meanings.length > 0
        ) {
          updateLocalCardAcceptedMeanings(
            currentCard.id,
            aiEval.updated_accepted_meanings
          );
        }

        if (aiEval.verdict === 'synonym') {
          await submitPassToBackend(currentCard, hadFailedBefore);
          setFeedback({
            kind: 'synonym',
            matchedTarget: trimmed,
            reasonId: aiEval.reason_id,
            demotedToDaily: false,
            wasFailedBeforeThisTurn: hadFailedBefore,
          });
          return;
        }

        if (aiEval.verdict === 'typo') {
          await submitPassToBackend(currentCard, hadFailedBefore);
          setFeedback({
            kind: 'typo',
            matchedTarget: aiEval.correction || localEval.matchedTarget,
            reasonId: aiEval.reason_id,
            demotedToDaily: false,
            wasFailedBeforeThisTurn: hadFailedBefore,
          });
          return;
        }

        // Verdict === 'wrong' atau AI sedang tidak tersedia
        await handleFailure(
          'wrong',
          aiEval.correction || localEval.matchedTarget,
          aiEval.ai_unavailable ? undefined : aiEval.reason_id
        );
      } catch {
        // Fallback aman: jika API gagal, perlakukan sebagai wrong biasa
        await handleFailure('wrong', localEval.matchedTarget);
      } finally {
        setEvaluatingAi(false);
      }
    },
    [
      currentCard,
      evaluatingAi,
      failedIds,
      feedback,
      handleFailure,
      submitPassToBackend,
      submitting,
      updateLocalCardAcceptedMeanings,
      userInput,
    ]
  );

  /**
   * Tombol Darurat (User Override): "Jawaban saya benar (Loloskan)"
   * Menyimpan ketikan user sebagai sinonim resmi, membatalkan status gagal/demotion sesi ini,
   * dan meloloskan kartu.
   */
  const handleUserOverride = useCallback(async () => {
    if (!currentCard || !feedback || feedback.kind !== 'wrong' || overriding) return;

    const synonymText = userInput.trim();
    if (!synonymText) return;

    setOverriding(true);
    setError('');
    try {
      const synRes = await lingoloopApi.addCardSynonym(currentCard.id, synonymText);
      updateLocalCardAcceptedMeanings(
        currentCard.id,
        synRes.updated_accepted_meanings || []
      );

      // Batalkan status gagal & demotion jika kartu belum pernah gagal sebelum giliran ini
      if (!feedback.wasFailedBeforeThisTurn) {
        setFailedIds((prev) => {
          const next = new Set(prev);
          next.delete(currentCard.id);
          return next;
        });
        if (feedback.demotedToDaily) {
          setDemotedCount((prev) => Math.max(0, prev - 1));
        }
      }

      // Loloskan kartu ke backend (mengembalikan progres / mastery sesuai sesi)
      await submitPassToBackend(currentCard, feedback.wasFailedBeforeThisTurn);

      setFeedback({
        kind: 'override_passed',
        matchedTarget: synonymText,
        reasonId: `"${synonymText}" disimpan sebagai sinonim resmi agar langsung dikenali di sesi berikutnya.`,
        demotedToDaily: false,
        wasFailedBeforeThisTurn: feedback.wasFailedBeforeThisTurn,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan sinonim override ke server.'
      );
    } finally {
      setOverriding(false);
    }
  }, [
    currentCard,
    feedback,
    overriding,
    submitPassToBackend,
    updateLocalCardAcceptedMeanings,
    userInput,
  ]);

  const isPassFeedback = (kind: FeedbackKind): boolean =>
    kind === 'exact' ||
    kind === 'synonym' ||
    kind === 'typo' ||
    kind === 'override_passed';

  const handleNextCard = useCallback(() => {
    if (!currentCard || !feedback) return;
    stopSpeaking();

    const passed = isPassFeedback(feedback.kind);
    const remaining = queue.slice(1);

    if (passed) {
      setCompletedIds((prev) => {
        const next = new Set(prev);
        next.add(currentCard.id);
        return next;
      });
      setQueue(remaining);

      if (remaining.length === 0) {
        setIsCompleted(true);
        triggerCelebration();
      }
    } else {
      // Salah atau Lihat Jawaban -> pindahkan ke posisi paling belakang antrean!
      const updatedCard: Flashcard = {
        ...currentCard,
        is_mastered: false,
      };
      setQueue([...remaining, updatedCard]);
    }

    setUserInput('');
    setFeedback(null);
    setError('');
  }, [currentCard, feedback, queue, triggerCelebration]);

  // Tekan Enter saat feedback sedang tampil -> langsung lanjut ke kartu berikutnya
  useEffect(() => {
    if (!feedback || isCompleted || overriding) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleNextCard();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [feedback, handleNextCard, isCompleted, overriding]);

  const progressPercent =
    totalUnique === 0
      ? 0
      : isCompleted
      ? 100
      : Math.round((completedIds.size / totalUnique) * 100);

  const perfectCount = Math.max(0, totalUnique - failedIds.size);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70">
      {/* Top Progress Header */}
      <header className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 py-5 sm:gap-4 sm:px-6">
        <Link
          href={backHref}
          aria-label="Keluar dari sesi belajar"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
        >
          <X className="h-5 w-5" strokeWidth={2.2} />
        </Link>

        <div className="flex-1">
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className="truncate">{title}</span>
            <span>
              {completedIds.size} / {totalUnique} tuntas
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 transition-all duration-500 ease-out"
              style={{
                width: `${Math.max(progressPercent, totalUnique > 0 ? 5 : 0)}%`,
              }}
            />
          </div>
        </div>

        {/* Accent Toggle */}
        <div className="inline-flex shrink-0 rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-semibold shadow-sm">
          {(['en-US', 'en-GB'] as SpeechAccent[]).map((acc) => (
            <button
              key={acc}
              type="button"
              onClick={() => setAccent(acc)}
              className={`rounded-lg px-2.5 py-1.5 transition-all ${
                accent === acc
                  ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {acc === 'en-US' ? 'US' : 'UK'}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 pb-24 pt-2 sm:px-6 sm:pb-12">
        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {isCompleted ? (
          /* Layar Selesai Sesi + Confetti */
          <div className="tactile-card w-full p-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-500/25">
              <Trophy className="h-8 w-8" strokeWidth={2.2} />
            </div>

            <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Sesi Typing Recall Selesai!
            </h1>
            <p className="mt-2 text-sm font-medium text-slate-500">
              Seluruh antrean berhasil kamu jawab dengan benar. Ingatan aktifmu makin tajam!
            </p>

            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
                <p className="text-2xl font-extrabold text-indigo-700">{totalUnique}</p>
                <p className="text-xs font-semibold text-indigo-600">Kata Tuntas</p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
                <p className="text-2xl font-extrabold text-emerald-700">{perfectCount}</p>
                <p className="text-xs font-semibold text-emerald-600">Langsung Benar</p>
              </div>
              <div className="rounded-xl border border-violet-100 bg-violet-50/60 p-4">
                <p className="inline-flex items-center gap-1 text-2xl font-extrabold text-violet-700">
                  <Flame className="h-5 w-5" />
                  {latestStreak ?? 1}
                </p>
                <p className="text-xs font-semibold text-violet-600">Daily Streak</p>
              </div>
            </div>

            {demotedCount > 0 && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
                {demotedCount} kartu Mastered yang sempat lupa sudah otomatis dikembalikan ke
                antrean Review Harian agar tidak lupa lagi.
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Link href={backHref} className="flex-1">
                <TactileButton variant="primary" fullWidth>
                  <ArrowLeft className="h-4 w-4" />
                  {backLabel}
                </TactileButton>
              </Link>
              <Link href="/stories" className="flex-1">
                <TactileButton variant="outline" fullWidth>
                  <BookMarked className="h-4 w-4" />
                  Buat Micro-Story
                </TactileButton>
              </Link>
            </div>
          </div>
        ) : !currentCard ? (
          /* Antrean Kosong */
          <div className="tactile-card w-full p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">
              {emptyTitle}
            </h1>
            <p className="mt-2 text-sm font-medium text-slate-500">{emptyDescription}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {onRetryAll && (
                <TactileButton type="button" variant="secondary" onClick={onRetryAll}>
                  <RotateCcw className="h-4 w-4" />
                  Muat Semua Kartu
                </TactileButton>
              )}
              <Link href={backHref}>
                <TactileButton variant="primary">{backLabel}</TactileButton>
              </Link>
            </div>
          </div>
        ) : (
          /* Active Typing Recall Card */
          <div className="space-y-5">
            <div className="tactile-card p-6 sm:p-8">
              {/* Top Badges */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {currentCard.part_of_speech && (
                    <span className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-700">
                      {currentCard.part_of_speech}
                    </span>
                  )}
                  {currentCard.is_mastered && !isRetryCard && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      <Sparkles className="h-3.5 w-3.5" />
                      Mastered
                    </span>
                  )}
                  {isRetryCard && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">
                      <RotateCcw className="h-3.5 w-3.5" />
                      Ulangi Lagi
                    </span>
                  )}
                </div>

                <span className="text-xs font-semibold text-slate-400">
                  Sisa antrean: {queue.length}
                </span>
              </div>

              {/* Word & Audio */}
              <div className="mt-6 text-center">
                <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
                  {currentCard.word}
                </h1>
                {currentCard.phonetic && (
                  <p className="mt-2 text-base font-medium text-slate-400 sm:text-lg">
                    {currentCard.phonetic}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => playAudio(currentCard.word, 'main-word', true)}
                  className={`mt-5 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                    speakingKey === 'main-word'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                  }`}
                >
                  <Volume2
                    className={`h-4 w-4 ${speakingKey === 'main-word' ? 'animate-pulse' : ''}`}
                  />
                  Putar Pelafalan ({accent === 'en-US' ? 'US' : 'UK'})
                </button>
              </div>

              {/* Typing Input Form */}
              <form onSubmit={handleCheckAnswer} className="mt-7 space-y-3.5">
                <div>
                  <label
                    htmlFor="recall-answer-input"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Ketik arti dalam bahasa Indonesia
                  </label>
                  <input
                    id="recall-answer-input"
                    ref={inputRef}
                    type="text"
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    disabled={Boolean(feedback) || submitting || evaluatingAi}
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    onFocus={(e) => {
                      e.currentTarget.scrollIntoView({
                        behavior: 'smooth',
                        block: 'center',
                      });
                    }}
                    placeholder="Ketik arti dalam bahasa Indonesia..."
                    className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3.5 text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>

                {!feedback && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <TactileButton
                      type="submit"
                      variant="primary"
                      size="lg"
                      fullWidth
                      disabled={submitting || evaluatingAi || !userInput.trim()}
                    >
                      {evaluatingAi ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Memeriksa kecocokan arti...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          {submitting ? 'Memeriksa...' : 'Periksa Jawaban'}
                        </>
                      )}
                    </TactileButton>

                    <TactileButton
                      type="button"
                      variant="outline"
                      size="lg"
                      fullWidth
                      disabled={submitting || evaluatingAi}
                      onClick={() => handleFailure('revealed')}
                      className="hover:!border-rose-200 hover:!bg-rose-50 hover:!text-rose-700"
                    >
                      <Eye className="h-4 w-4" />
                      Lihat Jawaban
                    </TactileButton>
                  </div>
                )}
              </form>
            </div>

            {/* Instant Feedback Banner */}
            {feedback && (
              <div
                className={`rounded-2xl border p-5 shadow-sm sm:p-6 ${
                  feedback.kind === 'exact' ||
                  feedback.kind === 'synonym' ||
                  feedback.kind === 'override_passed'
                    ? 'border-emerald-200 bg-emerald-50/80'
                    : feedback.kind === 'typo'
                    ? 'border-amber-200 bg-gradient-to-r from-emerald-50/80 to-amber-50/80'
                    : 'border-rose-200 bg-rose-50/80'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {feedback.kind === 'exact' && (
                      <div className="flex items-center gap-2 text-emerald-800">
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                        <h2 className="text-base font-extrabold">Benar! Keren!</h2>
                      </div>
                    )}

                    {feedback.kind === 'synonym' && (
                      <div className="flex items-start gap-2 text-emerald-800">
                        <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                        <div>
                          <h2 className="text-base font-extrabold">
                            Benar! Sinonim yang tepat.
                          </h2>
                          {feedback.reasonId && (
                            <p className="mt-0.5 text-xs font-medium text-emerald-700">
                              {feedback.reasonId}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {feedback.kind === 'override_passed' && (
                      <div className="flex items-start gap-2 text-emerald-800">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                        <div>
                          <h2 className="text-base font-extrabold">
                            Diloloskan & Disimpan sebagai Sinonim!
                          </h2>
                          {feedback.reasonId && (
                            <p className="mt-0.5 text-xs font-medium text-emerald-700">
                              {feedback.reasonId}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {feedback.kind === 'typo' && (
                      <div className="flex items-start gap-2 text-amber-900">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                        <div>
                          <h2 className="text-base font-extrabold text-emerald-800">
                            Lolos! Ada sedikit typo
                          </h2>
                          <p className="mt-0.5 text-sm font-semibold text-amber-900">
                            Ejaan yang benar:{' '}
                            <span className="rounded-md bg-amber-200/80 px-1.5 py-0.5 font-extrabold text-slate-900">
                              {feedback.matchedTarget}
                            </span>
                          </p>
                        </div>
                      </div>
                    )}

                    {(feedback.kind === 'wrong' || feedback.kind === 'revealed') && (
                      <div className="flex items-start gap-2 text-rose-800">
                        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                        <div>
                          <h2 className="text-base font-extrabold">
                            {feedback.kind === 'revealed'
                              ? 'Jawaban yang Benar'
                              : 'Belum Tepat — Yuk Ulangi Nanti!'}
                          </h2>
                          <p className="mt-1 text-base font-bold text-slate-900">
                            {currentCard.meaning_id}
                          </p>
                          {feedback.reasonId && (
                            <p className="mt-1 text-xs font-medium text-rose-700">
                              {feedback.reasonId}
                            </p>
                          )}
                          {feedback.demotedToDaily && (
                            <p className="mt-1.5 inline-block rounded-lg border border-rose-200 bg-white/80 px-2.5 py-1 text-xs font-semibold text-rose-700">
                              Kartu ini dikembalikan ke Review Harian agar tidak lupa lagi.
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {isPassFeedback(feedback.kind) && (
                      <p className="mt-1.5 text-sm font-semibold text-slate-700">
                        Arti lengkap:{' '}
                        <span className="font-bold text-slate-900">
                          {currentCard.meaning_id}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {/* Tombol Darurat (User Override) — hanya saat status wrong (bukan Lihat Jawaban) */}
                    {feedback.kind === 'wrong' && (
                      <button
                        type="button"
                        disabled={overriding}
                        onClick={handleUserOverride}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 shadow-sm transition-all hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" />
                        {overriding ? 'Menyimpan...' : 'Jawaban saya benar (Loloskan)'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => playAudio(currentCard.word, 'fb-word', true)}
                      title="Putar audio"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-indigo-600 shadow-sm hover:bg-indigo-50"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Synonyms */}
                {currentCard.synonyms && currentCard.synonyms.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Sinonim:
                    </span>
                    {currentCard.synonyms.map((syn) => (
                      <span
                        key={syn}
                        className="rounded-full border border-slate-200/80 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700"
                      >
                        {syn}
                      </span>
                    ))}
                  </div>
                )}

                {/* Example Sentences */}
                {currentCard.examples && currentCard.examples.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {currentCard.examples.slice(0, 2).map((ex, i) => (
                      <div
                        key={i}
                        className="flex items-start justify-between gap-2 rounded-xl border border-white/80 bg-white/90 p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-800">
                            {renderHighlightedSentence(ex.en, currentCard.word)}
                          </p>
                          <p className="mt-0.5 text-xs font-medium text-slate-500">{ex.id}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => playAudio(ex.en, `fb-ex-${i}`)}
                          title="Dengarkan kalimat"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-5">
                  <TactileButton
                    type="button"
                    variant={isPassFeedback(feedback.kind) ? 'primary' : 'danger'}
                    size="lg"
                    fullWidth
                    disabled={overriding}
                    onClick={handleNextCard}
                  >
                    {isPassFeedback(feedback.kind)
                      ? 'Lanjut ke Kartu Berikutnya'
                      : 'Paham, Ulangi Nanti'}
                    <ArrowRight className="h-4 w-4" />
                  </TactileButton>
                  <p className="mt-2 hidden text-center text-[11px] font-medium text-slate-500 sm:block">
                    Tekan{' '}
                    <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-semibold text-slate-700">
                      Enter
                    </kbd>{' '}
                    untuk lanjut
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
