'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookMarked,
  BookOpen,
  Flame,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Logo } from './Logo';
import { createClient } from '@/lib/supabase/client';
import { UserPlan, UserRole } from '@/types/lingoloop';

interface AppNavbarProps {
  streakCount?: number;
  plan?: UserPlan;
  role?: UserRole;
  userEmail?: string;
}

export function AppNavbar({
  streakCount = 0,
  plan = 'free',
  role = 'user',
  userEmail,
}: AppNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const isSuperAdmin = role === 'super_admin';

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  const navItems = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/dictionary', label: 'Dictionary', icon: BookOpen },
    { href: '/stories', label: 'Cerita Mikro', icon: BookMarked },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-7">
          <Logo href="/dashboard" size="sm" />
          <nav className="hidden items-center gap-1.5 sm:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200/70'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={2.2} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Shortcut Panel Admin — hanya tampil untuk super_admin */}
          {isSuperAdmin && (
            <Link
              href="/admin"
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                pathname?.startsWith('/admin')
                  ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-sm shadow-indigo-500/25'
                  : 'border border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100/80'
              }`}
            >
              <ShieldCheck className="h-4 w-4" strokeWidth={2.2} />
              <span className="hidden sm:inline">Panel Admin</span>
            </Link>
          )}

          {/* Daily Streak Badge */}
          <div
            title="Daily Streak Belajar"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-bold text-slate-800"
          >
            <Flame className="h-4 w-4 fill-indigo-500 text-indigo-600" />
            <span>{streakCount}</span>
          </div>

          {/* Plan Badge */}
          <span
            className={`hidden items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider sm:inline-flex ${
              plan === 'pro'
                ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600'
            }`}
          >
            {plan === 'pro' && <Sparkles className="h-3 w-3" />}
            {plan === 'pro' ? 'PRO' : 'GRATIS'}
          </span>

          {userEmail && (
            <span className="hidden max-w-[140px] truncate text-xs font-medium text-slate-500 md:inline">
              {userEmail}
            </span>
          )}

          <button
            onClick={handleLogout}
            title="Keluar"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </div>

      {/* Mobile Subnav */}
      <div className="flex border-t border-slate-100 bg-white px-4 py-2 sm:hidden">
        <div
          className={`grid w-full gap-2 ${isSuperAdmin ? 'grid-cols-4' : 'grid-cols-3'}`}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                    : 'bg-slate-50 text-slate-600'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
          {isSuperAdmin && (
            <Link
              href="/admin"
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold ${
                pathname?.startsWith('/admin')
                  ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white'
                  : 'bg-indigo-50 text-indigo-700'
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              Admin
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
