import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: 'LingoLoop — Hafal Kosa Kata Inggris Tanpa Gampang Lupa',
  description:
    'Belajar kosa kata bahasa Inggris lebih cepat dan melekat lama dengan Flashcard SRS SM-2, AI Auto-Fill 5 Detik, dan Contextual Micro-Stories.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={plusJakarta.variable}>
      <body className="min-h-screen overflow-x-hidden bg-white font-sans text-slate-900 antialiased selection:bg-indigo-100 selection:text-indigo-950">
        {children}
      </body>
    </html>
  );
}
