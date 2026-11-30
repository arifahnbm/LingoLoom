// Konfigurasi LingoLoop Vocab Clipper Extension
// Ganti API_BASE_URL & WEB_APP_URL ke domain Vercel saat sudah production
const LINGOLOOP_CONFIG = {
  API_BASE_URL: "http://localhost:4000",
  WEB_APP_URL: "http://localhost:3000",
  SUPABASE_URL: "https://encjligfbtdfhjrhdpim.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_rj3_MCRCzDgK36RVC5syxw_huDABnHm",
};

if (typeof globalThis !== 'undefined') {
  globalThis.LINGOLOOP_CONFIG = LINGOLOOP_CONFIG;
}
