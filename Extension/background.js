/* global importScripts, chrome, LINGOLOOP_CONFIG */
importScripts('config.js');

const CONTEXT_MENU_ID = 'lingoloop-save-word';
const NOT_LOGGED_IN_MSG =
  'Silakan login dulu lewat ikon LingoLoop di pojok kanan atas browser.';

function getConfig() {
  return (
    globalThis.LINGOLOOP_CONFIG || {
      API_BASE_URL: 'http://localhost:4000',
      WEB_APP_URL: 'http://localhost:3000',
      SUPABASE_URL: '',
      SUPABASE_ANON_KEY: '',
    }
  );
}

// ============================================================================
// Lifecycle & Context Menu ("Simpan ke LingoLoop")
// ============================================================================

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['floating_enabled'], (res) => {
    if (typeof res.floating_enabled !== 'boolean') {
      chrome.storage.local.set({ floating_enabled: true });
    }
  });

  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: CONTEXT_MENU_ID,
      title: 'Simpan ke LingoLoop: "%s"',
      contexts: ['selection'],
    });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== CONTEXT_MENU_ID || !tab || !tab.id) return;
  const word = (info.selectionText || '').trim();
  if (!word) return;

  chrome.tabs.sendMessage(
    tab.id,
    {
      type: 'LINGOLOOP_OPEN_POPOVER',
      word,
    },
    () => {
      // Abaikan error jika halaman internal chrome:// tidak mendukung content script
      void chrome.runtime.lastError;
    }
  );
});

// ============================================================================
// Supabase Auth & Auto-Refresh Token Helpers
// ============================================================================

async function getStorage(keys) {
  return new Promise((resolve) => {
    chrome.storage.local.get(keys, (result) => resolve(result || {}));
  });
}

async function setStorage(values) {
  return new Promise((resolve) => {
    chrome.storage.local.set(values, () => resolve());
  });
}

async function removeStorage(keys) {
  return new Promise((resolve) => {
    chrome.storage.local.remove(keys, () => resolve());
  });
}

function assertSupabaseConfigured() {
  const cfg = getConfig();
  if (
    !cfg.SUPABASE_URL ||
    !cfg.SUPABASE_ANON_KEY ||
    cfg.SUPABASE_URL.includes('your-project-ref')
  ) {
    throw new Error(
      'SUPABASE_URL & SUPABASE_ANON_KEY belum diisi di Extension/config.js.'
    );
  }
  return cfg;
}

async function loginWithEmailPassword(email, password) {
  const cfg = assertSupabaseConfigured();
  const res = await fetch(
    `${cfg.SUPABASE_URL}/auth/v1/token?grant_type=password`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: cfg.SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({ email, password }),
    }
  );

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    const rawMsg = data.error_description || data.msg || data.error || '';
    throw new Error(
      rawMsg.toLowerCase().includes('invalid login credentials')
        ? 'Email atau kata sandi salah. Silakan periksa kembali.'
        : rawMsg || 'Gagal masuk ke akun LingoLoop.'
    );
  }

  const user = {
    id: data.user?.id || '',
    email: data.user?.email || email,
    full_name:
      data.user?.user_metadata?.full_name ||
      data.user?.user_metadata?.name ||
      '',
  };

  await setStorage({
    access_token: data.access_token,
    refresh_token: data.refresh_token || '',
    user,
  });

  // Ambil daftar deck agar default_deck_id otomatis terisi bila belum diset
  let decks = [];
  try {
    const decksData = await authorizedBackendFetch('/api/decks');
    decks = decksData.decks || [];
    const stored = await getStorage(['default_deck_id']);
    if (!stored.default_deck_id && decks.length > 0) {
      await setStorage({ default_deck_id: decks[0].id });
    }
  } catch {
    // Tetap berhasil login meski Backend sedang offline
  }

  return { user, decks };
}

async function loginWithGoogle() {
  const cfg = assertSupabaseConfigured();
  if (!chrome.identity || typeof chrome.identity.launchWebAuthFlow !== 'function') {
    throw new Error('Browser tidak mendukung login Google (chrome.identity).');
  }

  const redirectTo = chrome.identity.getRedirectURL();
  const authUrl = `${cfg.SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(
    redirectTo
  )}`;

  const callbackUrl = await new Promise((resolve, reject) => {
    chrome.identity.launchWebAuthFlow(
      { url: authUrl, interactive: true },
      (responseUrl) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        if (!responseUrl) {
          reject(new Error('Login Google dibatalkan.'));
          return;
        }
        resolve(responseUrl);
      }
    );
  });

  const parsed = new URL(callbackUrl);
  const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));
  const queryParams = parsed.searchParams;

  const oauthError =
    hashParams.get('error_description') ||
    queryParams.get('error_description') ||
    hashParams.get('error') ||
    queryParams.get('error');
  if (oauthError) {
    throw new Error(`Login Google gagal: ${oauthError}`);
  }

  const accessToken = hashParams.get('access_token');
  const refreshToken = hashParams.get('refresh_token') || '';

  if (!accessToken) {
    throw new Error(
      `Token login Google tidak ditemukan. Pastikan "${redirectTo}" sudah ditambahkan di Supabase → Authentication → URL Configuration → Redirect URLs.`
    );
  }

  // Ambil profil user dari Supabase Auth
  const userRes = await fetch(`${cfg.SUPABASE_URL}/auth/v1/user`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      apikey: cfg.SUPABASE_ANON_KEY,
    },
  });
  const userData = await userRes.json().catch(() => ({}));
  if (!userRes.ok || !userData.id) {
    throw new Error('Gagal memverifikasi profil akun Google di Supabase.');
  }

  const user = {
    id: userData.id || '',
    email: userData.email || '',
    full_name:
      userData.user_metadata?.full_name ||
      userData.user_metadata?.name ||
      '',
  };

  await setStorage({
    access_token: accessToken,
    refresh_token: refreshToken,
    user,
  });

  let decks = [];
  try {
    const decksData = await authorizedBackendFetch('/api/decks');
    decks = decksData.decks || [];
    const stored = await getStorage(['default_deck_id']);
    if (!stored.default_deck_id && decks.length > 0) {
      await setStorage({ default_deck_id: decks[0].id });
    }
  } catch {
    // Tetap berhasil login meski Backend sedang offline
  }

  return { user, decks };
}

async function refreshAccessToken() {
  const cfg = assertSupabaseConfigured();
  const { refresh_token } = await getStorage(['refresh_token']);
  if (!refresh_token) return null;

  const res = await fetch(
    `${cfg.SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: cfg.SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({ refresh_token }),
    }
  );

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    await removeStorage(['access_token', 'refresh_token', 'user']);
    return null;
  }

  const nextState = {
    access_token: data.access_token,
    refresh_token: data.refresh_token || refresh_token,
  };
  if (data.user) {
    nextState.user = {
      id: data.user.id || '',
      email: data.user.email || '',
      full_name:
        data.user.user_metadata?.full_name ||
        data.user.user_metadata?.name ||
        '',
    };
  }
  await setStorage(nextState);
  return data.access_token;
}

/**
 * Proxy fetch terotorisasi ke Backend LingoLoop + Auto-Refresh Token saat 401.
 */
async function authorizedBackendFetch(path, options = {}, hasRetried = false) {
  const cfg = getConfig();
  const { access_token } = await getStorage(['access_token']);

  if (!access_token) {
    const err = new Error(NOT_LOGGED_IN_MSG);
    err.code = 'NOT_LOGGED_IN';
    throw err;
  }

  let response;
  try {
    response = await fetch(`${cfg.API_BASE_URL}${path}`, {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${access_token}`,
        ...(options.headers || {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new Error(
      `Tidak dapat terhubung ke Backend (${cfg.API_BASE_URL}). Pastikan server berjalan.`
    );
  }

  // Auto-refresh token otomatis jika menerima 401 Unauthorized
  if (response.status === 401 && !hasRetried) {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) {
      return authorizedBackendFetch(path, options, true);
    }
    const err = new Error(NOT_LOGGED_IN_MSG);
    err.code = 'NOT_LOGGED_IN';
    throw err;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(
      data.error || `Permintaan gagal (HTTP ${response.status}).`
    );
    err.status = response.status;
    err.code = data.code || 'API_ERROR';
    throw err;
  }

  return data;
}

async function checkBackendHealth() {
  const cfg = getConfig();
  try {
    const res = await fetch(`${cfg.API_BASE_URL}/health`, { method: 'GET' });
    if (!res.ok) return { ok: false };
    const data = await res.json().catch(() => ({}));
    return { ok: data.status === 'ok', data };
  } catch {
    return { ok: false };
  }
}

// ============================================================================
// Message Router (komunikasi aman dari content.js & popup.js -> background.js)
// ============================================================================

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    try {
      switch (message?.type) {
        case 'LOGIN': {
          const result = await loginWithEmailPassword(
            String(message.email || '').trim(),
            String(message.password || '')
          );
          sendResponse({ ok: true, data: result });
          break;
        }

        case 'LOGIN_GOOGLE': {
          const result = await loginWithGoogle();
          sendResponse({ ok: true, data: result });
          break;
        }

        case 'LOGOUT': {
          await removeStorage(['access_token', 'refresh_token', 'user']);
          sendResponse({ ok: true });
          break;
        }

        case 'GET_STATE': {
          const stored = await getStorage([
            'access_token',
            'user',
            'default_deck_id',
            'floating_enabled',
          ]);
          sendResponse({
            ok: true,
            data: {
              loggedIn: Boolean(stored.access_token && stored.user),
              user: stored.user || null,
              default_deck_id: stored.default_deck_id || '',
              floating_enabled:
                typeof stored.floating_enabled === 'boolean'
                  ? stored.floating_enabled
                  : true,
              config: getConfig(),
            },
          });
          break;
        }

        case 'CHECK_HEALTH': {
          const health = await checkBackendHealth();
          sendResponse({ ok: true, data: health });
          break;
        }

        case 'GET_DECKS': {
          const data = await authorizedBackendFetch('/api/decks');
          const stored = await getStorage(['default_deck_id']);
          const decks = data.decks || [];
          let defaultDeckId = stored.default_deck_id || '';

          // Pastikan default_deck_id valid atau pilih deck pertama
          if (
            decks.length > 0 &&
            !decks.some((d) => d.id === defaultDeckId)
          ) {
            defaultDeckId = decks[0].id;
            await setStorage({ default_deck_id: defaultDeckId });
          }

          sendResponse({
            ok: true,
            data: { decks, default_deck_id: defaultDeckId },
          });
          break;
        }

        case 'AUTO_FILL': {
          const data = await authorizedBackendFetch('/api/ai/auto-fill', {
            method: 'POST',
            body: {
              word: String(message.word || '').trim(),
              context: message.context || 'daily',
            },
          });
          sendResponse({ ok: true, data });
          break;
        }

        case 'SAVE_CARD': {
          const payload = { ...(message.payload || {}) };
          // Pastikan source_url hanya dikirim jika URL http/https valid (sesuai Zod Backend)
          if (
            payload.source_url &&
            !/^https?:\/\//i.test(String(payload.source_url))
          ) {
            payload.source_url = null;
          }
          payload.source_type = 'extension';

          const data = await authorizedBackendFetch('/api/cards', {
            method: 'POST',
            body: payload,
          });
          sendResponse({ ok: true, data });
          break;
        }

        default:
          sendResponse({ ok: false, error: 'Tipe pesan tidak dikenal.' });
      }
    } catch (err) {
      sendResponse({
        ok: false,
        error: err instanceof Error ? err.message : 'Terjadi kesalahan.',
        code: err?.code || 'ERROR',
        status: err?.status || 0,
      });
    }
  })();

  // Return true untuk menjaga channel sendResponse tetap terbuka pada operasi async
  return true;
});
