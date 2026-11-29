import { Request, Response, NextFunction } from 'express';
import { isSupabaseConfigured, supabaseAdmin, supabaseAuth } from '../config/supabase';
import { verifyAdminToken } from '../utils/adminToken';

/**
 * Middleware khusus Super Admin:
 * 1. Menerima token sesi Super Admin khusus dari `POST /api/admin/auth/login`, ATAU
 * 2. Menerima Bearer JWT Supabase milik user dengan `profiles.role === 'super_admin'`.
 */
export async function requireSuperAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!isSupabaseConfigured) {
    res.status(503).json({
      error: 'Supabase belum dikonfigurasi di Backend/.env.',
    });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Token autentikasi tidak ditemukan.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Token autentikasi kosong.' });
    return;
  }

  // 1. Cek apakah token adalah token khusus Super Admin (.env login)
  if (token.startsWith('lladmin.')) {
    const adminPayload = verifyAdminToken(token);
    if (!adminPayload) {
      res.status(401).json({ error: 'Sesi Super Admin tidak valid atau telah kedaluwarsa.' });
      return;
    }

    req.user = {
      id: adminPayload.sub,
      email: adminPayload.email,
      role: 'super_admin',
      fullName: 'Super Admin',
    };
    next();
    return;
  }

  // 2. Fallback: cek Bearer JWT Supabase dengan role === 'super_admin'
  try {
    const { data, error } = await supabaseAuth.auth.getUser(token);
    if (error || !data.user) {
      res.status(401).json({ error: 'Sesi login tidak valid atau telah kedaluwarsa.' });
      return;
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('id, email, role, full_name, avatar_url')
      .eq('id', data.user.id)
      .single();

    if (profileError || !profile || profile.role !== 'super_admin') {
      res.status(403).json({
        error: 'Akses ditolak. Halaman ini hanya dapat diakses oleh Super Admin.',
      });
      return;
    }

    req.user = {
      id: profile.id,
      email: profile.email || data.user.email || '',
      role: 'super_admin',
      fullName: profile.full_name || '',
      avatarUrl: profile.avatar_url || '',
    };

    next();
  } catch (err) {
    console.error('[requireSuperAdmin] Error:', err);
    res.status(500).json({ error: 'Gagal memverifikasi otorisasi Super Admin.' });
  }
}
