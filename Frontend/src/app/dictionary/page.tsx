'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Play,
  Search,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { AppNavbar } from '@/components/ui/AppNavbar';
import { TactileButton } from '@/components/ui/TactileButton';
import { createClient } from '@/lib/supabase/client';
import { ApiError, lingoloopApi } from '@/lib/api';
import { speakEnglish } from '@/lib/speech';
import {
  DictionaryCard,
  DictionaryStatusFilter,
  ProfileOverviewResponse,
} from '@/types/lingoloop';

export default function DictionaryPage() {
  const router = useRouter();
  const [overview, setOverview] = useState<ProfileOverviewResponse | null>(null);
  const [cards, setCards] = useState<DictionaryCard[]>([]);
  const [stats, setStats] = useState({
    total_words: 0,
    mastered_count: 0,
    learning_count: 0,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<DictionaryStatusFilter>('all');
  const [reviewScope, setReviewScope] = useState<DictionaryStatusFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDictionary = useCallback(
    async (searchVal: string, statusVal: DictionaryStatusFilter) => {
      setError('');
      try {
        const supabase = createClient();
        const { data: sessionData } = await supabase.auth.getSession();
        if (!sessionData.session) {
          router.replace('/login');
          return;
        }

        const [profileRes, dictRes] = await Promise.all([
          lingoloopApi.getProfileOverview(),
          lingoloopApi.getDictionary(searchVal, statusVal),
        ]);

        setOverview(profileRes);
        setCards(dictRes.cards);
        setStats(dictRes.stats);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          router.replace('/login');
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat Dictionary. Pastikan Backend berjalan.'
        );
      } finally {
        setLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDictionary(searchQuery, statusFilter);
    }, 180);
    return () => clearTimeout(timer);
  }, [loadDictionary, searchQuery, statusFilter]);

  const reviewScopeCount =
    reviewScope === 'mastered'
      ? stats.mastered_count
      : reviewScope === 'learning'
      ? stats.learning_count
      : stats.total_words;

  const reviewOptions: Array<{
    id: DictionaryStatusFilter;
    label: string;
    count: number;
  }> = [
    { id: 'all', label: 'Ulas Semua', count: stats.total_words },
    { id: 'mastered', label: 'Ulas Mastered Saja', count: stats.mastered_count },
    { id: 'learning', label: 'Ulas Belum Mastered', count: stats.learning_count },
  ];

  return (
    <div className="min-h-screen bg-slate-50/70 pb-16">
      <AppNavbar
        streakCount={overview?.stats.streak_count ?? 0}
        plan={overview?.profile.plan || 'free'}
        role={overview?.profile.role || 'user'}
        userEmail={overview?.profile.email}
      />

      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-7 sm:px-6">
        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-semibold text-rose-700">
            {error}
          </div>
        )}

        {/* Header & Ulas Hafalan CTA Banner */}
        <section className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-600 p-6 text-white shadow-lg shadow-indigo-500/15 sm:p-7">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                <BookOpen className="h-3.5 w-3.5" />
                Kamus Pribadi • Active Recall
              </span>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Dictionary Kosakatamu
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm font-medium text-indigo-100">
                Uji daya ingatmu dengan mode ketik (Typing Recall). Jika kamu lupa kartu yang
                sudah Mastered, sistem otomatis mengembalikannya ke Review Harian!
              </p>

              {/* Quick Review Scope Selector */}
              <div className="mt-5 flex flex-wrap gap-2">
                {reviewOptions.map((opt) => {
                  const isActive = reviewScope === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setReviewScope(opt.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                        isActive
                          ? 'bg-white text-indigo-700 shadow-sm'
                          : 'bg-white/15 text-white hover:bg-white/25'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                          isActive
                            ? 'bg-indigo-100 text-indigo-700'
                            : 'bg-white/20 text-white'
                        }`}
                      >
                        {opt.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-2 lg:w-60">
              <Link
                href={`/study/dictionary?filter=${reviewScope}`}
                className={reviewScopeCount === 0 ? 'pointer-events-none opacity-60' : ''}
              >
                <button
                  type="button"
                  disabled={reviewScopeCount === 0}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-extrabold text-indigo-700 shadow-md transition-all hover:bg-indigo-50 active:scale-[0.99] disabled:cursor-not-allowed"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Ulas Hafalan ({reviewScopeCount} Kata)
                </button>
              </Link>
              <p className="text-center text-[11px] font-medium text-indigo-100/90">
                Mode Ketik • Toleransi Typo Pintar
              </p>
            </div>
          </div>
        </section>

        {/* 3 Clean Stat Cards */}
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="tactile-card flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-slate-900">{stats.total_words}</p>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total Kosakata
              </p>
            </div>
          </div>

          <div className="tactile-card flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-emerald-700">{stats.mastered_count}</p>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Mastered
              </p>
            </div>
          </div>

          <div className="tactile-card flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-blue-700">{stats.learning_count}</p>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Belum Mastered
              </p>
            </div>
          </div>
        </section>

        {/* Search & Filter Tabs */}
        <section className="tactile-card p-5">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kata bahasa Inggris, arti Indonesia, atau nama deck..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'mastered', label: 'Mastered' },
                  { id: 'learning', label: 'Belum Mastered' },
                ] as Array<{ id: DictionaryStatusFilter; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                    statusFilter === tab.id
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Vocabulary Grid */}
          <div className="mt-5">
            {loading ? (
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="h-32 animate-pulse rounded-2xl border border-slate-100 bg-slate-100/70"
                  />
                ))}
              </div>
            ) : cards.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center">
                <Sparkles className="mx-auto h-8 w-8 text-indigo-400" />
                <h3 className="mt-3 text-base font-bold text-slate-900">
                  {stats.total_words === 0
                    ? 'Kamus pribadimu masih kosong'
                    : 'Tidak ada kata yang cocok'}
                </h3>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  {stats.total_words === 0
                    ? 'Tambahkan kosakata pertamamu dari Dashboard agar muncul di Dictionary.'
                    : 'Coba ubah kata kunci pencarian atau filter status di atas.'}
                </p>
                {stats.total_words === 0 && (
                  <Link href="/dashboard" className="mt-4 inline-block">
                    <TactileButton variant="primary" size="sm">
                      Tambah Kata di Dashboard
                    </TactileButton>
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {cards.map((card) => (
                  <div
                    key={card.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all hover:border-indigo-200 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-lg font-extrabold tracking-tight text-slate-900">
                            {card.word}
                          </h3>
                          {card.phonetic && (
                            <p className="text-xs font-medium text-slate-400">
                              {card.phonetic}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            speakEnglish(card.word, { audioUrl: card.audio_url })
                          }
                          title={`Putar pelafalan ${card.word}`}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-600 transition-colors hover:bg-indigo-100"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      </div>

                      <p className="mt-2.5 text-sm font-semibold leading-snug text-slate-700">
                        {card.meaning_id}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <span className="inline-flex max-w-[140px] items-center gap-1 truncate rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                        <Layers className="h-3 w-3 shrink-0 text-slate-400" />
                        <span className="truncate">{card.deck_title}</span>
                      </span>

                      {card.is_mastered ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Mastered
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                          <Clock className="h-3 w-3" />
                          Belum Mastered
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
