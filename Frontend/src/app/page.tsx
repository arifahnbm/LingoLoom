import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Brain,
  Check,
  Infinity as InfinityIcon,
  Sparkles,
  Volume2,
  Wand2,
  Zap,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { DemoFlashcard } from '@/components/landing/DemoFlashcard';

const SHOW_PRICING = false;

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Clean Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo href="/" />

          {SHOW_PRICING && (
            <nav className="hidden items-center gap-7 md:flex">
              <a
                href="#harga"
                className="text-sm font-semibold text-slate-600 transition-colors hover:text-indigo-600"
              >
                Harga
              </a>
            </nav>
          )}

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/login"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 transition-all hover:from-violet-700 hover:via-indigo-700 hover:to-blue-700 hover:shadow-md sm:px-5"
            >
              Mulai Gratis
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:pb-28 lg:pt-24">
          {/* Subtle modern ambient violet-blue radial aura */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-24 -z-10 mx-auto h-[460px] max-w-5xl rounded-full bg-gradient-to-tr from-violet-100/70 via-indigo-50/50 to-blue-100/70 blur-3xl"
          />

          <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12">
            {/* Copywriting */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/70 px-3.5 py-1.5 text-xs font-semibold text-indigo-700">
                <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                Belajar Kosa Kata Inggris Lebih Cerdas & Melekat Lama
              </div>

              <h1 className="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl lg:text-[3.35rem]">
                Hafal Kosa Kata Inggris{' '}
                <span className="brand-gradient-text">Tanpa Gampang Lupa</span>
              </h1>

              <p className="mt-5 max-w-xl text-base font-medium leading-relaxed text-slate-600 sm:text-lg">
                LingoLoop menggabungkan <strong className="font-semibold text-slate-900">Flashcard SRS pintar (SM-2)</strong>,{' '}
                <strong className="font-semibold text-slate-900">AI Auto-Fill 5 Detik</strong>, dan{' '}
                <strong className="font-semibold text-slate-900">Contextual Micro-Stories</strong> agar setiap kata baru langsung
                melekat di memori jangka panjangmu.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all hover:from-violet-700 hover:via-indigo-700 hover:to-blue-700 hover:shadow-xl hover:shadow-indigo-500/30"
                >
                  Mulai Belajar Gratis
                  <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                </Link>
                <a
                  href="#fitur"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-base font-semibold text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50"
                >
                  Lihat Cara Kerjanya
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-indigo-600" strokeWidth={2.5} />
                  Unlimited kartu teks gratis
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-indigo-600" strokeWidth={2.5} />
                  Audio pelafalan US & UK instan
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-indigo-600" strokeWidth={2.5} />
                  Tanpa kartu kredit
                </span>
              </div>
            </div>

            {/* Interactive Demo Flashcard Widget */}
            <div className="lg:col-span-6">
              <div className="relative rounded-3xl border border-indigo-100/90 bg-gradient-to-br from-violet-50/60 via-white to-blue-50/70 p-5 shadow-xl shadow-indigo-950/[0.04] sm:p-8">
                <DemoFlashcard />
              </div>
            </div>
          </div>
        </section>

        {/* Bento Grid Keunggulan */}
        <section id="fitur" className="border-t border-slate-100 bg-slate-50/60 px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-700 shadow-sm">
                <Zap className="h-3.5 w-3.5 text-blue-600" />3 Pilar LingoLoop
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Dirancang agar Otakmu Belajar Lebih Ringan, Bukan Lebih Keras
              </h2>
              <p className="mt-3 text-base font-medium text-slate-500">
                Tidak ada lagi tabel hafalan membosankan. Cukup 5–10 menit sehari dengan ritme
                yang terbukti secara ilmiah.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-12">
              {/* Pillar 1 */}
              <div className="tactile-card flex flex-col justify-between p-7 md:col-span-5">
                <div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-md shadow-blue-500/20">
                    <InfinityIcon className="h-6 w-6" strokeWidth={2.2} />
                  </div>
                  <h3 className="mt-5 text-xl font-bold tracking-tight text-slate-900">
                    Unlimited Basic Flashcards + SRS SM-2
                  </h3>
                  <p className="mt-2.5 text-sm font-medium leading-relaxed text-slate-600">
                    Buat deck dan kartu sebanyak yang kamu mau secara gratis. Algoritma{' '}
                    <strong className="font-semibold text-slate-900">Spaced Repetition (SM-2)</strong> otomatis menjadwalkan ulang kata
                    tepat sebelum kamu melupakannya.
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap gap-2">
                  <span className="rounded-lg border border-rose-200/80 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
                    Lupa • 10 mnt
                  </span>
                  <span className="rounded-lg border border-amber-200/80 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                    Susah • 1 hari
                  </span>
                  <span className="rounded-lg border border-blue-200/80 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                    Ingat • 6 hari
                  </span>
                  <span className="rounded-lg border border-indigo-200/80 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                    Mudah • 10 hari
                  </span>
                </div>
              </div>

              {/* Pillar 2 */}
              <div className="tactile-card flex flex-col justify-between bg-gradient-to-br from-white via-white to-indigo-50/40 p-7 md:col-span-7">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/20">
                      <Wand2 className="h-6 w-6" strokeWidth={2.2} />
                    </div>
                    <span className="rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                      AI Auto-Fill 5 Detik
                    </span>
                  </div>
                  <h3 className="mt-5 text-xl font-bold tracking-tight text-slate-900">
                    Ketik 1 Kata, Kartu Lengkap Langsung Jadi
                  </h3>
                  <p className="mt-2.5 text-sm font-medium leading-relaxed text-slate-600">
                    Tidak perlu bolak-balik kamus. Ketik satu kata bahasa Inggris dan pilih
                    konteks (Harian, Kerja, atau Akademik) — AI langsung mengisi phonetic IPA,
                    arti Indonesia natural, sinonim, dan 2 contoh kalimat siap pakai.
                  </p>
                </div>
                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  {[
                    { label: 'Phonetic IPA', val: '/məˈtɪk.jə.ləs/' },
                    { label: 'Arti Natural', val: 'Sangat teliti' },
                    { label: 'Audio Gratis', val: 'Aksen US & UK' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-sm"
                    >
                      <span className="block text-[11px] font-semibold uppercase tracking-wide text-indigo-600">
                        {item.label}
                      </span>
                      <span className="mt-1 block text-sm font-bold text-slate-900">
                        {item.val}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pillar 3 - Full Width Bento */}
              <div className="tactile-card grid items-center gap-6 bg-gradient-to-r from-white via-violet-50/30 to-blue-50/50 p-7 md:col-span-12 md:grid-cols-12">
                <div className="md:col-span-7">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                    <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                    Contextual Micro-Stories
                  </div>
                  <h3 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    Sulit Menghafal Beberapa Kata? Jadikan Cerita Pendek!
                  </h3>
                  <p className="mt-3 text-sm font-medium leading-relaxed text-slate-600 sm:text-base">
                    AI otomatis memilih 5–7 kata yang paling sering kamu lupa dan merangkainya
                    menjadi cerita bahasa Inggris yang seru. Klik kata yang disorot untuk melihat
                    arti & catatan konteks, lengkap dengan mini audio player.
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm md:col-span-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Cuplikan Micro-Story
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                      <Volume2 className="h-3.5 w-3.5" /> Audio Ready
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-medium leading-relaxed text-slate-700">
                    &ldquo;Even on hectic mornings, Nadia stayed{' '}
                    <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 font-bold text-indigo-700 ring-1 ring-indigo-200/80">
                      resilient
                    </span>{' '}
                    and took{' '}
                    <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 font-bold text-indigo-700 ring-1 ring-indigo-200/80">
                      meticulous
                    </span>{' '}
                    notes before her{' '}
                    <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 font-bold text-indigo-700 ring-1 ring-indigo-200/80">
                      eloquent
                    </span>{' '}
                    speech.&rdquo;
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Section (disembunyikan sementara lewat SHOW_PRICING) */}
        {SHOW_PRICING && (
          <section id="harga" className="bg-white px-4 py-20 sm:px-6">
            <div className="mx-auto max-w-5xl">
              <div className="mx-auto max-w-2xl text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-700">
                  <Brain className="h-3.5 w-3.5" />
                  Transparan & Ramah Pelajar
                </span>
                <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                  Mulai Gratis Selamanya, Upgrade Saat Butuh AI Tanpa Batas
                </h2>
              </div>

              <div className="mt-12 grid gap-6 md:grid-cols-2">
                {/* Free Plan */}
                <div className="tactile-card flex flex-col justify-between p-7 sm:p-8">
                  <div>
                    <span className="inline-block rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Paket Gratis
                    </span>
                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-4xl font-extrabold text-slate-900">Rp 0</span>
                      <span className="text-sm font-medium text-slate-500">/ selamanya</span>
                    </div>
                    <p className="mt-2 text-sm font-medium text-slate-500">
                      Semua kebutuhan inti belajar kosa kata tanpa batasan jumlah kartu.
                    </p>

                    <ul className="mt-6 space-y-3 text-sm font-medium text-slate-700">
                      {[
                        'Unlimited Deck & Basic Flashcard Teks',
                        'Algoritma SRS SM-2 & Pelacakan Daily Streak',
                        'Audio Pelafalan US & UK Gratis (Web Speech API)',
                        'AI Auto-Fill hingga 5 kata / hari',
                        'Contextual Micro-Story 1 cerita / minggu',
                      ].map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                            <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                          </span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href="/register"
                    className="mt-8 inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50"
                  >
                    Mulai Gratis Sekarang
                  </Link>
                </div>

                {/* Pro Plan */}
                <div className="relative flex flex-col justify-between rounded-2xl border border-indigo-200 bg-gradient-to-b from-indigo-50/50 via-white to-white p-7 shadow-lg shadow-indigo-500/10 sm:p-8">
                  <span className="absolute -top-3.5 right-6 rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-white shadow-sm">
                    Paling Populer
                  </span>

                  <div>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-100/80 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-700">
                      <Sparkles className="h-3.5 w-3.5" />
                      LingoLoop Pro
                    </span>
                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-4xl font-extrabold text-slate-900">Rp 29rb</span>
                      <span className="text-sm font-medium text-slate-500">/ bulan</span>
                    </div>
                    <p className="mt-2 text-sm font-medium text-slate-600">
                      Untuk persiapan IELTS, TOEFL, karier internasional, dan pembelajar aktif.
                    </p>

                    <ul className="mt-6 space-y-3 text-sm font-medium text-slate-700">
                      {[
                        'Semua fitur di Paket Gratis',
                        'AI Auto-Fill 5 Detik TANPA BATAS (Harian, Kerja, Akademik)',
                        'Contextual Micro-Stories TANPA BATAS setiap minggu',
                        'Pilihan level cerita Pemula, Menengah, hingga Mahir',
                        'Prioritas fitur audio & statistik memori lanjutan',
                      ].map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-violet-600 to-blue-600 text-white">
                            <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                          </span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href="/register"
                    className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition-all hover:from-violet-700 hover:via-indigo-700 hover:to-blue-700"
                  >
                    <Sparkles className="h-4 w-4" />
                    Coba LingoLoop Sekarang
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white px-4 py-12 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center text-center">
          <Logo href="/" size="sm" />
          <p className="mt-3 max-w-md text-sm font-medium leading-relaxed text-slate-500">
            Dibangun untuk membantu pembelajar Indonesia menguasai kosa kata bahasa Inggris
            dengan efektif.
          </p>
          <div className="mt-7 w-full border-t border-slate-100 pt-6">
            <p className="text-xs font-medium text-slate-400">
              © {new Date().getFullYear()} LingoLoop. Seluruh hak cipta dilindungi.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
