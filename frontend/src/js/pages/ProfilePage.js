import { BaseComponent } from '../components/BaseComponent.js';
import { Formatters } from '../core/Formatters.js';

/**
 * Layar Profil Akun & Hak Akses RBAC Polimorfik (`Pengguna.getHakAkses()`).
 */
export class ProfilePage extends BaseComponent {
  #user;
  #navigate;

  constructor(selector, { user, navigate }) {
    super(selector);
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

    return `
      <div class="figma-form-grid">
        <section class="card">
          <div class="card-header">
            <div style="display:flex;align-items:center;gap:12px;">
              <div class="avatar-circle" style="width:44px;height:44px;font-size:15px;">${Formatters.initials(u.nama)}</div>
              <div>
                <h2 class="card-title">${Formatters.escapeHtml(u.nama)}</h2>
                <p class="card-subtitle">${Formatters.escapeHtml(u.jabatan || (u.role === 'hrd' ? 'Admin HRD' : 'Karyawan'))} • NIP ${Formatters.escapeHtml(u.nip)}</p>
              </div>
            </div>
            ${Formatters.statusBadge(u.statusAkun || 'aktif')}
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
  }
}
