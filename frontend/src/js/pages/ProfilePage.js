import { BaseComponent } from '../components/BaseComponent.js';
import { Formatters } from '../core/Formatters.js';

/**
 * Layar Profil Akun & Hak Akses RBAC Polimorfik (`Pengguna.getHakAkses()`).
 */
export class ProfilePage extends BaseComponent {
  #user;

  constructor(selector, { user }) {
    super(selector);
    this.#user = user;
  }

  loadAndMount() {
    this.mount();
  }

  render() {
    const u = this.#user || {};
    const hakAkses = u.hakAkses || [];
    return `
      <div class="grid-2">
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Identitas Akun Pengguna</h2>
              <p class="card-subtitle">Data profil & divisi terdaftar</p>
            </div>
            ${Formatters.statusBadge(u.statusAkun || 'aktif')}
          </div>
          <div class="form-grid">
            <div class="card-elevated">
              <div><strong>Nama Lengkap:</strong> ${Formatters.escapeHtml(u.nama)}</div>
              <div><strong>NIP:</strong> <code>${Formatters.escapeHtml(u.nip)}</code></div>
              <div><strong>Email:</strong> ${Formatters.escapeHtml(u.email)}</div>
              <div><strong>Role Sistem:</strong> ${u.role === 'hrd' ? 'Admin HRD (AdminHRD extends Pengguna)' : 'Karyawan (Karyawan extends Pengguna)'}</div>
              <div><strong>Divisi:</strong> ${Formatters.escapeHtml(u.division?.nama || '-')}</div>
              <div><strong>Kuota Cuti Tahunan:</strong> ${Math.max(0, (u.kuotaCutiTahunan ?? 12) - (u.kuotaCutiTerpakai ?? 0))} / ${u.kuotaCutiTahunan ?? 12} Hari tersisa</div>
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Hak Akses Polimorfik (RBAC)</h2>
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
}
