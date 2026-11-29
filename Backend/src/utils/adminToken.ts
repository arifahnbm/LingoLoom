import crypto from 'crypto';

export interface AdminTokenPayload {
  sub: string;
  email: string;
  role: 'super_admin';
  iat: number;
  exp: number;
}

const TOKEN_TTL_SECONDS = 24 * 60 * 60; // 24 jam

function getSigningSecret(): string {
  const secret =
    process.env.ADMIN_JWT_SECRET?.trim() ||
    process.env.ENCRYPTION_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!secret) {
    throw new Error('ADMIN_JWT_SECRET atau ENCRYPTION_SECRET belum dikonfigurasi di Backend/.env.');
  }
  return secret;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function safeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function signAdminToken(email: string): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: AdminTokenPayload = {
    sub: 'env-super-admin',
    email,
    role: 'super_admin',
    iat: nowSec,
    exp: nowSec + TOKEN_TTL_SECONDS,
  };

  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encodedPayload)
    .digest('base64url');

  return `lladmin.${encodedPayload}.${signature}`;
}

export function verifyAdminToken(token: string): AdminTokenPayload | null {
  if (!token || !token.startsWith('lladmin.')) return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [, encodedPayload, receivedSig] = parts;
  if (!encodedPayload || !receivedSig) return null;

  try {
    const expectedSig = crypto
      .createHmac('sha256', getSigningSecret())
      .update(encodedPayload)
      .digest('base64url');

    if (!safeStringEqual(receivedSig, expectedSig)) {
      return null;
    }

    const payload = JSON.parse(base64UrlDecode(encodedPayload)) as AdminTokenPayload;
    if (payload.role !== 'super_admin') return null;
    if (!payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) return null;

    return payload;
  } catch {
    return null;
  }
}
