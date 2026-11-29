'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { TypingRecallSession } from '@/components/study/TypingRecallSession';
import { createClient } from '@/lib/supabase/client';
import { ApiError, lingoloopApi } from '@/lib/api';
import { DictionaryStatusFilter, Flashcard } from '@/types/lingoloop';

function DictionaryStudyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawFilter = (searchParams.get('filter') || 'all').toLowerCase();
  const filter: DictionaryStatusFilter =
    rawFilter === 'mastered' || rawFilter === 'learning' ? rawFilter : 'all';

  const [title, setTitle] = useState('Ulas Hafalan Dictionary');
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const supabase = createClient();
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        router.replace('/login');
        return;
      }

      const res = await lingoloopApi.getDictionaryStudyQueue(filter);
      setTitle(res.title || 'Ulas Hafalan Dictionary');
      setCards(res.cards);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace('/login');
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat antrean Ulas Hafalan Dictionary.'
      );
    } finally {
      setLoading(false);
    }
  }, [filter, router]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50/70 p-6">
        <div className="tactile-card h-[360px] w-full max-w-xl animate-pulse bg-slate-100/80" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50/70 p-6">
        <div className="tactile-card max-w-md p-6 text-center">
          <p className="text-sm font-semibold text-rose-700">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <TypingRecallSession
      key={`${filter}-${cards.length}`}
      title={title}
      mode="dictionary_review"
      initialCards={cards}
      backHref="/dictionary"
      backLabel="Kembali ke Dictionary"
      emptyTitle="Tidak Ada Kosakata di Filter Ini"
      emptyDescription="Coba pilih filter Ulas Semua di halaman Dictionary atau tambahkan kosakata baru di Dashboard."
    />
  );
}

export default function DictionaryStudyPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50/70 p-6">
          <div className="tactile-card h-[360px] w-full max-w-xl animate-pulse bg-slate-100/80" />
        </div>
      }
    >
      <DictionaryStudyContent />
    </Suspense>
  );
}
