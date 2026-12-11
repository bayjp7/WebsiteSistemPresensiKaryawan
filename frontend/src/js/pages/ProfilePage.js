import { BaseComponent } from '../components/BaseComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar Profil Akun, Keamanan Kata Sandi (Supabase Auth) & Hak Akses RBAC Polimorfik (`Pengguna.getHakAkses()`).
 */
export class ProfilePage extends BaseComponent {
  #api;
  #user;
  #navigate;

  constructor(selector, { api, user, navigate }) {
    super(selector);
    this.#api = api;
    this.#user = user;
    this.#navigate = navigate;
  }

  loadAndMount() {
    this.mount();
  }

  render() {
    const u = this.#user || {};
    const hakAkses = u.hakAkses || [];
    const sisaCuti = Math.max(0, (u.kuotaCutiTahunan ?? 12) - (u.kuotaCutiTerpakai ?? 0));
    const authLinked = Boolean(u.supabaseAuthLinked);

    return `
      <div class="figma-form-grid">
        <div class="figma-stack">
          <section class="card">
            <div class="card-header">
              <div style="display:flex;align-items:center;gap:12px;">
                <div class="avatar-circle" style="width:44px;height:44px;font-size:15px;">${Formatters.initials(u.nama)}</div>
                <div>
                  <h2 class="card-title">${Formatters.escapeHtml(u.nama)}</h2>
                  <p class="card-subtitle">${Formatters.escapeHtml(u.jabatan || (u.role === 'hrd' ? 'Admin HRD' : 'Karyawan'))} • NIP ${Formatters.escapeHtml(u.nip)}</p>
                </div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <span class="badge ${authLinked ? 'badge-lime' : 'badge-sky'}">
                  ${authLinked ? '✓ Supabase Auth Aktif' : 'Akun Seed Lokal'}
                </span>
                ${Formatters.statusBadge(u.statusAkun || 'aktif')}
              </div>
            </div>

            <div class="grid-2" style="gap:12px;">
              <div class="form-group">
                <span class="form-label">Email Kantor Resmi</span>
                <div class="form-control">${Formatters.escapeHtml(u.email)}</div>
              </div>
              <div class="form-group">
                <span class="form-label">Divisi Penempatan</span>
                <div class="form-control">${Formatters.escapeHtml(u.division?.nama || '-')}</div>
              </div>
              <div class="form-group">
                <span class="form-label">Role Sistem (OOP)</span>
                <div class="form-control">${u.role === 'hrd' ? 'Admin HRD (AdminHRD extends Pengguna)' : 'Karyawan (Karyawan extends Pengguna)'}</div>
              </div>
              <div class="form-group">
                <span class="form-label">Sisa Kuota Cuti Tahunan</span>
                <div class="lime-value-box">${sisaCuti} / ${u.kuotaCutiTahunan ?? 12} Hari Tersisa</div>
              </div>
            </div>
          </section>

          <!-- UBAH KATA SANDI (SINKRON SUPABASE AUTH) -->
          <section class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title" style="font-size:13px;text-transform:uppercase;letter-spacing:0.03em;">UBAH KATA SANDI & KEAMANAN AKUN</h2>
                <p class="card-subtitle">Perubahan kata sandi otomatis tersinkronisasi ke Supabase Auth (<code>auth.users</code>)</p>
              </div>
            </div>

            <form id="change-pw-form" class="form-grid" style="gap:14px;">
              <div class="form-group">
                <label class="form-label" for="cp-current">Kata Sandi Saat Ini</label>
                <input id="cp-current" type="password" class="form-control" placeholder="Masukkan kata sandi saat ini..." required />
              </div>

              <div class="grid-2" style="gap:12px;">
                <div class="form-group">
                  <label class="form-label" for="cp-new">Kata Sandi Baru (Min. 6 Karakter)</label>
                  <input id="cp-new" type="password" class="form-control" minlength="6" placeholder="Minimal 6 karakter..." required />
                </div>
                <div class="form-group">
                  <label class="form-label" for="cp-confirm">Konfirmasi Kata Sandi Baru</label>
                  <input id="cp-confirm" type="password" class="form-control" minlength="6" placeholder="Ulangi kata sandi baru..." required />
                </div>
              </div>

              <div style="display:flex;justify-content:flex-end;">
                <button type="submit" class="btn-lime" id="cp-submit-btn">🔒 Perbarui Kata Sandi</button>
              </div>
            </form>
          </section>
        </div>

        <div class="figma-stack">
          <section class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title" style="font-size:13px;text-transform:uppercase;letter-spacing:0.03em;">HAK AKSES POLIMORFIK (RBAC)</h2>
                <p class="card-subtitle">Hasil pemanggilan <code>getHakAkses()</code> pada instance user aktif</p>
              </div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              ${hakAkses.map((perm) => `<span class="badge badge-lime">${Formatters.escapeHtml(perm)}</span>`).join('')}
            </div>
          </section>

          <div class="sop-card">
            <div class="sop-card-title">Keamanan Sesi & Autentikasi</div>
            <p>
              Token sesi dilindungi tanda tangan HMAC-SHA256 dan akan otomatis dicabut saat Anda klik Keluar Sesi. Saat kata sandi diperbarui, akun Anda otomatis ditautkan ke Supabase Auth.
            </p>
          </div>
        </div>
      </div>
    `;
  }

  bindEvents() {
    const actionsEl = document.querySelector('#topbar-page-actions');
    if (actionsEl) {
      const target = this.#user?.role === 'hrd' ? '/hrd/monitoring' : '/dashboard';
      actionsEl.innerHTML = `<button type="button" class="btn-secondary btn-sm" id="btn-back-dash">← Kembali ke Dashboard</button>`;
      actionsEl.querySelector('#btn-back-dash')?.addEventListener('click', () => this.#navigate?.(target));
    }

    const form = this.container.querySelector('#change-pw-form');
    const btn = this.container.querySelector('#cp-submit-btn');

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const currentPassword = this.container.querySelector('#cp-current').value;
      const newPassword = this.container.querySelector('#cp-new').value;
      const confirmPassword = this.container.querySelector('#cp-confirm').value;

      btn.disabled = true;
      btn.textContent = 'Menyimpan ke Supabase Auth...';
      try {
        await this.#api.post('/auth/change-password', {
          currentPassword,
          newPassword,
          confirmPassword
        });
        this.#user = { ...this.#user, supabaseAuthLinked: true };
        this.#api.setUser(this.#user);
        Toast.success('Kata sandi berhasil diperbarui & tersinkronisasi ke Supabase Auth!');
        this.mount();
      } catch (err) {
        Toast.error(err.message);
        btn.disabled = false;
        btn.textContent = '🔒 Perbarui Kata Sandi';
      }
    });
  }
}
