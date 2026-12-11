import { BaseComponent } from '../components/BaseComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 01 - Login Dual-Portal Attendify (Portal Karyawan & Panel Admin HRD).
 */
export class LoginPage extends BaseComponent {
  #api;
  #onLoginSuccess;
  #onForgotPassword;
  #activePortal = 'karyawan';
  #showPassword = false;
  #portals = {
    karyawan: {
      email: 'rafiansyah@attendify.id',
      nip: '2510511163',
      nama: 'Rafiansyah S.'
    },
    hrd: {
      email: 'sinta.m@attendify.id',
      nip: '2510511150',
      nama: 'Sinta Maharani'
    }
  };

  constructor(selector, { api, onLoginSuccess, onForgotPassword = null }) {
    super(selector);
    this.#api = api;
    this.#onLoginSuccess = onLoginSuccess;
    this.#onForgotPassword = onForgotPassword;
  }

  async loadAndMount() {
    try {
      const res = await this.#api.get('/auth/demo-accounts');
      const accounts = res.data || [];
      const emp = accounts.find((a) => a.role === 'karyawan');
      const hrd = accounts.find((a) => a.role === 'hrd');
      if (emp) this.#portals.karyawan = { email: emp.email, nip: emp.nip, nama: emp.nama };
      if (hrd) this.#portals.hrd = { email: hrd.email, nip: hrd.nip, nama: hrd.nama };
    } catch {
      // Gunakan default akun seed lokal jika API belum merespons
    }
    this.mount();
  }

  render() {
    const isKaryawan = this.#activePortal === 'karyawan';
    const current = isKaryawan ? this.#portals.karyawan : this.#portals.hrd;

    return `
      <div class="login-wrapper">
        <section class="login-showcase">
          <div class="login-showcase-content">
            <div class="login-brand-row">
              <div class="login-brand-icon">A</div>
              <div class="login-brand-text">
                <div class="login-brand-name">Attendify</div>
                <div class="login-brand-sub">Sistem Presensi GPS</div>
              </div>
            </div>
            <h1 class="login-showcase-title">
              Sistem Presensi Karyawan<br />Berbasis GPS
            </h1>
          </div>
          <div class="login-circle-lg" aria-hidden="true"></div>
          <div class="login-circle-sm" aria-hidden="true"></div>
        </section>

        <section class="login-panel">
          <div class="card login-card">
            <h2 style="font-size:23px;font-weight:700;margin-bottom:6px;letter-spacing:-0.02em;">Masuk ke Akun Attendify</h2>
            <p style="color:var(--text-secondary);font-size:13px;margin-bottom:18px;">
              Pilih portal akses dan masukkan NIP atau email kantor resmi Anda.
            </p>

            <div class="portal-grid" role="tablist" aria-label="Pilih Portal Akses">
              <button
                type="button"
                class="portal-option ${isKaryawan ? 'active' : ''}"
                data-portal="karyawan"
              >
                <div class="portal-option-title">
                  <span class="portal-radio-dot"></span>
                  <span>Portal Karyawan</span>
                </div>
                <div class="portal-option-sub">Presensi GPS &amp; Izin Mandiri</div>
              </button>

              <button
                type="button"
                class="portal-option ${!isKaryawan ? 'active' : ''}"
                data-portal="hrd"
              >
                <div class="portal-option-title">
                  <span class="portal-radio-dot"></span>
                  <span>Panel Admin HRD</span>
                </div>
                <div class="portal-option-sub">Monitoring &amp; Approval SDM</div>
              </button>
            </div>

            <form id="login-form" class="form-grid">
              <div class="form-group">
                <label class="form-label" for="login-identifier">NIP (Nomor Induk Pegawai) atau Email Kantor</label>
                <div class="input-affix-wrap">
                  <input
                    id="login-identifier"
                    type="text"
                    value="${Formatters.escapeHtml(current.email)}"
                    placeholder="Contoh: ${Formatters.escapeHtml(current.email)}"
                    required
                  />
                  <span class="input-nip-tag" id="login-nip-hint">NIP: ${Formatters.escapeHtml(current.nip)}</span>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label" for="login-password">Kata Sandi Akun</label>
                <div class="input-affix-wrap">
                  <input
                    id="login-password"
                    type="${this.#showPassword ? 'text' : 'password'}"
                    value="attendify123"
                    placeholder="Masukkan kata sandi..."
                    required
                  />
                  <button type="button" class="input-toggle-btn" id="toggle-pw-btn">
                    ${this.#showPassword ? 'Sembunyikan' : 'Tampilkan'}
                  </button>
                </div>
              </div>

              <div class="login-meta-row">
                <label class="remember-label">
                  <input type="checkbox" id="remember-session" checked />
                  <span>Ingat sesi perangkat ini</span>
                </label>
                <button type="button" class="forgot-link" id="forgot-pw-btn">Lupa Kata Sandi?</button>
              </div>

              <div id="login-error-box" style="display:none;color:#FCA5A5;font-size:12px;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.3);padding:10px 12px;border-radius:10px;"></div>

              <button type="submit" class="btn-lime" id="login-submit-btn" style="width:100%;padding:12px 18px;border-radius:12px;">
                ${isKaryawan ? 'Masuk ke Dashboard Karyawan →' : 'Masuk ke Panel Admin HRD →'}
              </button>

              <button type="button" class="btn-secondary" id="alt-portal-login-btn" style="width:100%;padding:11px 18px;border-radius:12px;">
                ${isKaryawan ? 'Masuk sebagai Admin HRD →' : 'Masuk sebagai Karyawan →'}
              </button>
            </form>
          </div>
        </section>
      </div>
    `;
  }

  bindEvents() {
    const form = this.container.querySelector('#login-form');
    const idInput = this.container.querySelector('#login-identifier');
    const pwInput = this.container.querySelector('#login-password');
    const nipHint = this.container.querySelector('#login-nip-hint');
    const errBox = this.container.querySelector('#login-error-box');
    const submitBtn = this.container.querySelector('#login-submit-btn');

    this.container.querySelectorAll('[data-portal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.#activePortal = btn.dataset.portal;
        this.mount();
      });
    });

    idInput?.addEventListener('input', () => {
      const val = idInput.value.trim().toLowerCase();
      if (val === this.#portals.karyawan.email || val === this.#portals.karyawan.nip) {
        nipHint.textContent = `NIP: ${this.#portals.karyawan.nip}`;
      } else if (val === this.#portals.hrd.email || val === this.#portals.hrd.nip) {
        nipHint.textContent = `NIP: ${this.#portals.hrd.nip}`;
      } else {
        nipHint.textContent = '';
      }
    });

    this.container.querySelector('#toggle-pw-btn')?.addEventListener('click', () => {
      const typedEmail = idInput.value;
      const typedPw = pwInput.value;
      this.#showPassword = !this.#showPassword;
      this.mount();
      const newId = this.container.querySelector('#login-identifier');
      const newPw = this.container.querySelector('#login-password');
      if (newId) newId.value = typedEmail;
      if (newPw) newPw.value = typedPw;
    });

    this.container.querySelector('#forgot-pw-btn')?.addEventListener('click', () => {
      if (typeof this.#onForgotPassword === 'function') {
        this.#onForgotPassword();
      } else {
        window.location.hash = '#/forgot-password';
      }
    });

    const executeLogin = async (identifier, password) => {
      errBox.style.display = 'none';
      submitBtn.disabled = true;
      const prevLabel = submitBtn.textContent;
      submitBtn.textContent = 'Memverifikasi...';
      const rememberMe = Boolean(this.container.querySelector('#remember-session')?.checked ?? true);

      try {
        const res = await this.#api.post('/auth/login', {
          identifier: identifier.trim(),
          password,
          portal: this.#activePortal,
          rememberMe
        });
        this.#api.setToken(res.data.token, rememberMe);
        this.#api.setUser(res.data.user, rememberMe);
        Toast.success(`Selamat datang, ${res.data.user.nama}!`);
        this.#onLoginSuccess(res.data.user);
      } catch (err) {
        errBox.textContent = err.message;
        errBox.style.display = 'block';
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = prevLabel;
      }
    };

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await executeLogin(idInput.value, pwInput.value);
    });

    this.container.querySelector('#alt-portal-login-btn')?.addEventListener('click', () => {
      this.#activePortal = this.#activePortal === 'karyawan' ? 'hrd' : 'karyawan';
      this.mount();
      this.container.querySelector('#login-identifier')?.focus();
    });
  }
}
