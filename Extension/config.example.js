// Salin file ini menjadi Extension/config.js lalu isi nilai Supabase & URL Backend kamu
const LINGOLOOP_CONFIG = {
  API_BASE_URL: 'http://localhost:4000',
  WEB_APP_URL: 'http://localhost:3000',
  SUPABASE_URL: 'https://your-project-ref.supabase.co',
  SUPABASE_ANON_KEY: 'your-supabase-anon-key',
};

if (typeof globalThis !== 'undefined') {
  globalThis.LINGOLOOP_CONFIG = LINGOLOOP_CONFIG;
}
