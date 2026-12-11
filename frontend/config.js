/**
 * Konfigurasi URL API Frontend Attendify.
 * - Biarkan kosong ('') untuk deteksi otomatis:
 *   • Local dev (`localhost:5500`) -> otomatis mengarah ke `http://localhost:4000/api`
 *   • Deploy 1-Service (Render HTTPS) -> otomatis mengarah ke `${window.location.origin}/api`
 * - Jika Frontend di-deploy terpisah di Vercel/Netlify, isi dengan URL Backend Render/Railway Anda:
 *   Contoh: window.ATTENDIFY_API_URL = 'https://attendify-api.onrender.com/api';
 */
window.ATTENDIFY_API_URL = window.ATTENDIFY_API_URL || '';
