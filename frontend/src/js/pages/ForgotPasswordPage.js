import { BaseComponent } from '../components/BaseComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 09 - Lupa Password / Reset Password (Figma 1:1).
 * Alur 2 langkah aman:
 * 1. Validasi NIP / Email Kantor & penerbitan token pemulihan 15 menit.
 * 2. Pembuatan kata sandi baru yang langsung disinkronkan ke Supabase Auth (`auth.users`).
 */
export class ForgotPasswordPage extends BaseComponent {
  #api;
  #onBackToLogin;
  #step = 1; // 1 = minta tautan, 2 = buat kata sandi baru
  #resetMeta = null;
  #showPassword = false;

  constructor(selector, { api, onBackToLogin }) {
    super(selector);
    this.#api = api;
    this.#onBackToLogin = onBackToLogin;
  }

  loadAndMount() {
    this.mount();
  }

  render() {
    const isStep2 = this.#step === 2 && this.#resetMeta?.resetToken;

    return `
      <div class="forgot-page-shell">
        <header class="forgot-topbar">
          <div class="forgot-brand" id="forgot-brand-home" style="cursor:pointer;">
            <div class="dock-brand" style="width:36px;height:36px;font-size:16px;box-shadow:none;">A</div>
            <div style="line-height:1.15;">
              <div style="font-size:16px;font-weight:700;color:#FFFFFF;">Attendify</div>
              <div style="font-size:11px;color:var(--text-secondary);">Sistem Presensi GPS</div>
            </div>
          </div>

          <div class="forgot-server-pill">
            <span class="status-live-dot" style="color:var(--brand-primary-lime);"></span>
            <span>Server Online • Auth Service v2.4</span>
          </div>
        </header>

        <main class="forgot-center-stage">
          <section class="forgot-card">
            <div class="forgot-lock-box" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="4" y="11" width="16" height="10" rx="2"/>
                <path d="M8 11V7a4 4 0 0 1 8 0v4"/>
              </svg>
            </div>

            ${
              !isStep2
                ? `
              <h1 class="forgot-title">Lupa Kata Sandi Akun?</h1>
              <p class="forgot-desc">
                Masukkan NIP pegawai atau email kantor terdaftar. Kami akan mengirimkan tautan verifikasi aman untuk membuat kata sandi baru.
              </p>

              <form id="forgot-request-form" class="form-grid" style="gap:16px;margin-top:20px;">
                <div class="form-group">
                  <label class="form-label" for="fp-identifier">NIP (Nomor Induk) atau Email Kantor</label>
                  <input
                    id="fp-identifier"
                    type="text"
                    class="form-control"
                    placeholder="2510511157 atau nama@attendify.id"
                    required
                  />
                </div>

                <div class="forgot-info-box">
                  <span class="forgot-shield-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>
                    </svg>
                  </span>
                  <div>
                    <strong style="font-size:12px;color:var(--text-primary);display:block;">Tautan pemulihan hanya berlaku selama 15 menit.</strong>
                    <span style="font-size:11.5px;color:var(--text-secondary);">Pastikan Anda menggunakan jaringan kantor atau koneksi aman.</span>
                  </div>
                </div>

                <div id="fp-error-box" style="display:none;color:#FCA5A5;font-size:12px;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.3);padding:10px 12px;border-radius:10px;"></div>

                <button type="submit" class="btn-lime btn-full" id="fp-submit-btn" style="padding:12px 18px;border-radius:10px;">
                  ✈ Kirim Tautan Pemulihan
                </button>
              </form>
            `
                : `
              <h1 class="forgot-title">Buat Kata Sandi Baru</h1>
              <p class="forgot-desc">
                Tautan pemulihan aktif selama <strong>${this.#resetMeta.expiresInMinutes} menit</strong> untuk akun
                <strong style="color:var(--brand-primary-lime);">${Formatters.escapeHtml(this.#resetMeta.emailMasked)}</strong>
                (NIP ${Formatters.escapeHtml(this.#resetMeta.nip)}).
              </p>

              <form id="forgot-reset-form" class="form-grid" style="gap:14px;margin-top:20px;">
                <div class="form-group">
                  <label class="form-label" for="fp-new-pw">Kata Sandi Baru (Minimal 6 Karakter)</label>
                  <div class="input-affix-wrap">
                    <input
                      id="fp-new-pw"
                      type="${this.#showPassword ? 'text' : 'password'}"
                      placeholder="Masukkan kata sandi baru..."
                      minlength="6"
                      required
                    />
                    <button type="button" class="input-toggle-btn" id="fp-toggle-pw">
                      ${this.#showPassword ? 'Sembunyikan' : 'Tampilkan'}
                    </button>
                  </div>
                </div>

                <div class="form-group">
                  <label class="form-label" for="fp-confirm-pw">Konfirmasi Kata Sandi Baru</label>
                  <input
                    id="fp-confirm-pw"
                    type="${this.#showPassword ? 'text' : 'password'}"
                    class="form-control"
                    placeholder="Ulangi kata sandi baru..."
                    minlength="6"
                    required
                  />
                </div>

                <div class="forgot-info-box" style="border-color:rgba(195,245,60,0.3);background:rgba(195,245,60,0.06);">
                  <span style="color:var(--brand-primary-lime);font-size:15px;">✓</span>
                  <div>
                    <strong style="font-size:12px;color:var(--brand-primary-lime);display:block;">Tersinkronisasi ke Supabase Auth</strong>
                    <span style="font-size:11.5px;color:var(--text-secondary);">Kata sandi baru Anda langsung aktif dan dapat digunakan untuk login.</span>
                  </div>
                </div>

                <div id="fp-error-box" style="display:none;color:#FCA5A5;font-size:12px;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.3);padding:10px 12px;border-radius:10px;"></div>

                <button type="submit" class="btn-lime btn-full" id="fp-reset-btn" style="padding:12px 18px;border-radius:10px;">
                  ✓ Simpan Kata Sandi Baru
                </button>
              </form>
            `
            }

            <div style="text-align:center;margin-top:18px;">
              <button type="button" class="forgot-link" id="fp-back-login" style="font-size:12.5px;">
                ← Kembali ke Halaman Login
              </button>
            </div>
          </section>
        </main>

        <footer class="forgot-footer">
          <span>Kelompok 8 • UAS Pemrograman Berorientasi Objek (PBO)</span>
          <span>Lokasi Server: Fakultas Ilmu Komputer UPNVJ</span>
        </footer>
      </div>
    `;
  }

  bindEvents() {
    this.container.querySelector('#fp-back-login')?.addEventListener('click', () => this.#onBackToLogin?.());
    this.container.querySelector('#forgot-brand-home')?.addEventListener('click', () => this.#onBackToLogin?.());

    const errBox = this.container.querySelector('#fp-error-box');

    // Step 1: Request reset token
    this.container.querySelector('#forgot-request-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      errBox.style.display = 'none';
      const btn = this.container.querySelector('#fp-submit-btn');
      const identifier = this.container.querySelector('#fp-identifier').value.trim();

      btn.disabled = true;
      btn.textContent = 'Memverifikasi akun...';
      try {
        const res = await this.#api.post('/auth/forgot-password', { identifier });
        this.#resetMeta = res.data;
        this.#step = 2;
        Toast.success(`Tautan pemulihan aktif untuk ${res.data.emailMasked} (berlaku 15 menit).`);
        this.mount();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.style.display = 'block';
        btn.disabled = false;
        btn.textContent = '✈ Kirim Tautan Pemulihan';
      }
    });

    // Step 2: Toggle show password & Submit new password
    this.container.querySelector('#fp-toggle-pw')?.addEventListener('click', () => {
      const p1 = this.container.querySelector('#fp-new-pw')?.value || '';
      const p2 = this.container.querySelector('#fp-confirm-pw')?.value || '';
      this.#showPassword = !this.#showPassword;
      this.mount();
      const n1 = this.container.querySelector('#fp-new-pw');
      const n2 = this.container.querySelector('#fp-confirm-pw');
      if (n1) n1.value = p1;
      if (n2) n2.value = p2;
    });

    this.container.querySelector('#forgot-reset-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      errBox.style.display = 'none';
      const btn = this.container.querySelector('#fp-reset-btn');
      const newPassword = this.container.querySelector('#fp-new-pw').value;
      const confirmPassword = this.container.querySelector('#fp-confirm-pw').value;

      btn.disabled = true;
      btn.textContent = 'Menyimpan ke Supabase Auth...';
      try {
        await this.#api.post('/auth/reset-password', {
          resetToken: this.#resetMeta.resetToken,
          newPassword,
          confirmPassword
        });
        Toast.success('Kata sandi berhasil diperbarui! Silakan login dengan kata sandi baru Anda.');
        this.#onBackToLogin?.();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.style.display = 'block';
        btn.disabled = false;
        btn.textContent = '✓ Simpan Kata Sandi Baru';
      }
    });
  }
}
