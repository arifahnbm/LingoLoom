'use client';

import React from 'react';
import Link from 'next/link';
import { BookOpenCheck } from 'lucide-react';

interface LogoProps {
  href?: string;
  size?: 'sm' | 'md';
}

export function Logo({ href = '/', size = 'md' }: LogoProps) {
  const iconBox = size === 'sm' ? 'h-9 w-9 rounded-xl' : 'h-10 w-10 rounded-xl';
  const textClass = size === 'sm' ? 'text-xl' : 'text-2xl';

  return (
    <Link href={href} className="group inline-flex items-center gap-2.5 select-none">
      <span
        className={`${iconBox} flex items-center justify-center bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-600 text-white shadow-md shadow-indigo-500/25 transition-all duration-200 group-hover:scale-[1.03] group-hover:shadow-lg group-hover:shadow-indigo-500/30`}
      >
        <BookOpenCheck className={size === 'sm' ? 'h-5 w-5' : 'h-5 w-5'} strokeWidth={2.25} />
      </span>
      <span className={`${textClass} font-extrabold tracking-tight text-slate-900`}>
        Lingo<span className="brand-gradient-text">Loop</span>
      </span>
    </Link>
  );
}
