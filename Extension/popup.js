/* global chrome, LINGOLOOP_CONFIG */
(() => {
  const statusBadge = document.getElementById('status-badge');
  const statusText = document.getElementById('status-text');
  const globalAlert = document.getElementById('global-alert');

  const loginView = document.getElementById('login-view');
  const dashboardView = document.getElementById('dashboard-view');

  const loginForm = document.getElementById('login-form');
  const loginEmail = document.getElementById('login-email');
  const loginPassword = document.getElementById('login-password');
  const loginSubmit = document.getElementById('login-submit');
  const googleLoginBtn = document.getElementById('google-login-btn');
  const googleLoginText = document.getElementById('google-login-text');

  const userEmailEl = document.getElementById('user-email');
  const logoutBtn = document.getElementById('logout-btn');
  const deckSelect = document.getElementById('default-deck-select');
  const refreshDecksBtn = document.getElementById('refresh-decks-btn');
  const floatingToggle = document.getElementById('floating-toggle');

  const quickAddForm = document.getElementById('quick-add-form');
  const quickWordInput = document.getElementById('quick-word-input');
  const quickAddBtn = document.getElementById('quick-add-btn');
  const quickFeedback = document.getElementById('quick-feedback');
  const openDashboardBtn = document.getElementById('open-dashboard-btn');

  let webAppUrl =
    (globalThis.LINGOLOOP_CONFIG && globalThis.LINGOLOOP_CONFIG.WEB_APP_URL) ||
    'http://localhost:3000';

  function sendMessage(payload) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(payload, (response) => {
        if (chrome.runtime.lastError) {
          resolve({ ok: false, error: chrome.runtime.lastError.message });
          return;
        }
        resolve(response || { ok: false, error: 'Tidak ada respons.' });
      });
    });
  }

  function showAlert(type, message) {
    if (!message) {
      globalAlert.className = 'alert hidden';
      globalAlert.textContent = '';
      return;
    }
    globalAlert.className = `alert ${type}`;
    globalAlert.textContent = message;
  }

  function showQuickFeedback(type, message) {
    if (!message) {
      quickFeedback.className = 'quick-feedback hidden';
      quickFeedback.textContent = '';
      return;
    }
    quickFeedback.className = `quick-feedback ${type}`;
    quickFeedback.textContent = message;
  }

  async function checkConnection() {
    const res = await sendMessage({ type: 'CHECK_HEALTH' });
    const online = Boolean(res.ok && res.data?.ok);
    statusBadge.className = `status-badge ${online ? 'online' : 'offline'}`;
    statusText.textContent = online ? 'Terhubung' : 'Offline';
  }

  async function loadDecks() {
    deckSelect.innerHTML = '<option value="">Memuat daftar deck...</option>';
    const res = await sendMessage({ type: 'GET_DECKS' });

    if (!res.ok) {
      if (res.code === 'NOT_LOGGED_IN') {
        showLoginView();
        showAlert('error', 'Sesi login berakhir. Silakan masuk kembali.');
        return;
      }
      deckSelect.innerHTML = '<option value="">Gagal memuat deck</option>';
      showAlert('error', res.error || 'Gagal memuat daftar deck.');
      return;
    }

    const decks = res.data?.decks || [];
    const defaultDeckId = res.data?.default_deck_id || '';

    if (decks.length === 0) {
      deckSelect.innerHTML = '<option value="">Belum ada deck — buat di Dashboard</option>';
      return;
    }

    deckSelect.innerHTML = '';
    for (const deck of decks) {
      const opt = document.createElement('option');
      opt.value = deck.id;
      opt.textContent = `${deck.title} (${deck.total_cards || 0} kata)`;
      if (deck.id === defaultDeckId) opt.selected = true;
      deckSelect.appendChild(opt);
    }
  }

  function showLoginView() {
    dashboardView.classList.add('hidden');
    loginView.classList.remove('hidden');
  }

  async function showDashboardView(user, floatingEnabled) {
    loginView.classList.add('hidden');
    dashboardView.classList.remove('hidden');
    userEmailEl.textContent = user?.email || '-';
    floatingToggle.checked = Boolean(floatingEnabled);
    await loadDecks();
  }

  async function init() {
    checkConnection();
    const stateRes = await sendMessage({ type: 'GET_STATE' });
    if (stateRes.ok && stateRes.data?.config?.WEB_APP_URL) {
      webAppUrl = stateRes.data.config.WEB_APP_URL;
    }

    if (stateRes.ok && stateRes.data?.loggedIn) {
      await showDashboardView(stateRes.data.user, stateRes.data.floating_enabled);
    } else {
      showLoginView();
    }
  }

  // Event: Login Google
  if (googleLoginBtn) {
    googleLoginBtn.addEventListener('click', async () => {
      showAlert('', '');
      googleLoginBtn.disabled = true;
      if (googleLoginText) googleLoginText.textContent = 'Menghubungkan Google...';

      const res = await sendMessage({ type: 'LOGIN_GOOGLE' });

      googleLoginBtn.disabled = false;
      if (googleLoginText) googleLoginText.textContent = 'Masuk dengan Google';

      if (!res.ok) {
        showAlert('error', res.error || 'Gagal masuk dengan Google.');
        return;
      }

      const stateRes = await sendMessage({ type: 'GET_STATE' });
      const floatingEnabled =
        stateRes.ok && typeof stateRes.data?.floating_enabled === 'boolean'
          ? stateRes.data.floating_enabled
          : true;

      await showDashboardView(res.data?.user, floatingEnabled);
    });
  }

  // Event: Login Form
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showAlert('', '');
    loginSubmit.disabled = true;
    loginSubmit.textContent = 'Memproses...';

    const res = await sendMessage({
      type: 'LOGIN',
      email: loginEmail.value.trim(),
      password: loginPassword.value,
    });

    loginSubmit.disabled = false;
    loginSubmit.textContent = 'Masuk';

    if (!res.ok) {
      showAlert('error', res.error || 'Gagal masuk.');
      return;
    }

    loginPassword.value = '';
    showAlert('success', 'Berhasil masuk! Selamat belajar.');
    setTimeout(() => showAlert('', ''), 2500);
    await showDashboardView(res.data?.user, true);
  });

  // Event: Logout
  logoutBtn.addEventListener('click', async () => {
    await sendMessage({ type: 'LOGOUT' });
    showAlert('', '');
    showQuickFeedback('', '');
    showLoginView();
  });

  // Event: Default Deck Change
  deckSelect.addEventListener('change', () => {
    if (deckSelect.value) {
      chrome.storage.local.set({ default_deck_id: deckSelect.value });
    }
  });

  refreshDecksBtn.addEventListener('click', () => {
    showAlert('', '');
    loadDecks();
  });

  // Event: Toggle Tombol Melayang
  floatingToggle.addEventListener('change', () => {
    chrome.storage.local.set({ floating_enabled: floatingToggle.checked });
  });

  // Event: Quick Add Manual (Auto-fill AI -> Simpan ke Default Deck)
  quickAddForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showQuickFeedback('', '');

    const word = quickWordInput.value.trim();
    const deckId = deckSelect.value;

    if (!word) {
      quickWordInput.focus();
      return;
    }
    if (!deckId) {
      showQuickFeedback('err', 'Pilih atau buat Default Deck terlebih dahulu.');
      return;
    }

    quickAddBtn.disabled = true;
    quickAddBtn.textContent = 'AI...';

    const aiRes = await sendMessage({
      type: 'AUTO_FILL',
      word,
      context: 'daily',
    });

    if (!aiRes.ok) {
      quickAddBtn.disabled = false;
      quickAddBtn.textContent = 'Simpan';
      showQuickFeedback('err', aiRes.error || 'Gagal mengisi arti otomatis dengan AI.');
      return;
    }

    const aiData = aiRes.data || {};
    quickAddBtn.textContent = 'Menyimpan...';

    const saveRes = await sendMessage({
      type: 'SAVE_CARD',
      payload: {
        deck_id: deckId,
        word: aiData.word || word,
        phonetic: aiData.phonetic || '',
        part_of_speech: aiData.part_of_speech || '',
        meaning_id: aiData.meaning_id || word,
        accepted_meanings_id: Array.isArray(aiData.accepted_meanings_id)
          ? aiData.accepted_meanings_id
          : [],
        synonyms: Array.isArray(aiData.synonyms) ? aiData.synonyms : [],
        examples: Array.isArray(aiData.examples) ? aiData.examples : [],
        source_type: 'extension',
      },
    });

    quickAddBtn.disabled = false;
    quickAddBtn.textContent = 'Simpan';

    if (!saveRes.ok) {
      showQuickFeedback('err', saveRes.error || 'Gagal menyimpan kartu.');
      return;
    }

    quickWordInput.value = '';
    showQuickFeedback(
      'ok',
      `Tersimpan ✓ "${aiData.word || word}" — ${aiData.meaning_id || ''}`
    );
    loadDecks();
  });

  // Event: Buka Dashboard LingoLoop
  openDashboardBtn.addEventListener('click', () => {
    chrome.tabs.create({ url: `${webAppUrl.replace(/\/$/, '')}/dashboard` });
  });

  init();
})();
