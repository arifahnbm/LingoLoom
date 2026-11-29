import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { safeStringEqual, signAdminToken } from '../utils/adminToken';

const router = Router();

const adminLoginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid'),
  password: z.string().min(1, 'Kata sandi wajib diisi'),
});

/**
 * POST /api/admin/auth/login
 * Autentikasi Super Admin memakai email & password yang ditentukan di Backend/.env
 * (SUPER_ADMIN_EMAIL dan SUPER_ADMIN_PASSWORD).
 */
router.post('/login', (req: Request, res: Response) => {
  const configuredEmail = process.env.SUPER_ADMIN_EMAIL?.trim();
  const configuredPassword = process.env.SUPER_ADMIN_PASSWORD?.trim();

  if (!configuredEmail || !configuredPassword) {
    res.status(503).json({
      error:
        'SUPER_ADMIN_EMAIL dan SUPER_ADMIN_PASSWORD belum diisi di Backend/.env.',
    });
    return;
  }

  const parsed = adminLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Masukkan email dan kata sandi dengan benar.' });
    return;
  }

  const emailMatches = safeStringEqual(
    parsed.data.email.toLowerCase(),
    configuredEmail.toLowerCase()
  );
  const passwordMatches = safeStringEqual(parsed.data.password, configuredPassword);

  if (!emailMatches || !passwordMatches) {
    res.status(401).json({ error: 'Email atau kata sandi Super Admin salah.' });
    return;
  }

  try {
    const token = signAdminToken(configuredEmail);
    res.json({
      token,
      admin: {
        email: configuredEmail,
        role: 'super_admin' as const,
      },
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal membuat sesi Super Admin.',
    });
  }
});

export default router;
