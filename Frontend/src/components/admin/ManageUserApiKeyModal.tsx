'use client';

import React, { useEffect, useState } from 'react';
import { KeyRound, Save, Trash2, X } from 'lucide-react';
import { TactileButton } from '@/components/ui/TactileButton';
import { lingoloopApi } from '@/lib/api';
import { AdminUserItem } from '@/types/lingoloop';

interface ManageUserApiKeyModalProps {
  user: AdminUserItem | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function ManageUserApiKeyModal({
  user,
  onClose,
  onSuccess,
}: ManageUserApiKeyModalProps) {
  const [apiKey, setApiKey] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    setApiKey('');
    setError('');
  }, [user]);

  if (!user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      setError('Masukkan Gemini API Key baru terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await lingoloopApi.updateUserApiKey(user.id, {
        new_gemini_api_key: apiKey.trim(),
      });
      onSuccess(`Custom Gemini API Key untuk ${user.email} berhasil disimpan (terenkripsi)!`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan API Key pengguna.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async () => {
    const confirmed = window.confirm(
      `Hapus custom Gemini API Key milik ${user.email} agar kembali memakai API Key global server?`
    );
    if (!confirmed) return;

    setSubmitting(true);
    setError('');
    try {
      await lingoloopApi.updateUserApiKey(user.id, { clear_custom_api_key: true });
      onSuccess(`Custom API Key ${user.email} direset ke pengaturan global.`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mereset API Key pengguna.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm">
      <div className="tactile-card w-full max-w-md p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-lg font-bold tracking-tight text-slate-900">
                Setup API Key Pengguna
              </h3>
              <p className="text-xs font-medium text-slate-500">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Status saat ini */}
        <div className="mb-4 rounded-xl border border-slate-200/80 bg-slate-50 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Status API Key Saat Ini
            </span>
            {user.has_custom_api_key ? (
              <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-bold text-indigo-700">
                {user.masked_api_key || '••••••••'}
              </span>
            ) : (
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                Menggunakan Key Global
              </span>
            )}
          </div>
          <p className="mt-2 text-[11px] font-medium text-slate-500">
            Jika diisi, semua request AI milik pengguna ini otomatis memakai API Key khusus ini
            (disimpan terenkripsi AES-256-GCM).
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Gemini API Key Khusus User
            </label>
            <input
              type="password"
              autoComplete="new-password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Tempel Gemini API Key (AIza...)"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
            {user.has_custom_api_key ? (
              <button
                type="button"
                onClick={handleReset}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Reset ke Global
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <TactileButton type="button" variant="outline" size="sm" onClick={onClose}>
                Batal
              </TactileButton>
              <TactileButton type="submit" variant="primary" size="sm" disabled={submitting}>
                <Save className="h-4 w-4" />
                {submitting ? 'Menyimpan...' : 'Simpan API Key'}
              </TactileButton>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
