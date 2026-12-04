import { BaseComponent } from '../components/BaseComponent.js';
import { DatePickerHelper } from '../components/DatePickerHelper.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 10 - Profil Akun & Koreksi Presensi Mandiri (Figma 1:1).
 */
export class CorrectionPage extends BaseComponent {
  #api;
  #user;
  #navigate;
  #requests = [];
  #selectedMode = 'koreksi';
  #selectedTanggal = new Date().toISOString().slice(0, 10);

  constructor(selector, { api, user, navigate }) {
    super(selector);
    this.#api = api;
    this.#user = user;
    this.#navigate = navigate;
  }

  async loadAndMount() {
    try {
      const res = await this.#api.get('/leaves/my');
      this.#requests = (res.data || []).filter((r) => ['koreksi', 'lembur'].includes(r.kategori));
    } catch (err) {
      Toast.error(err.message);
    }
    this.mount();
  }

  render() {
    const todayIso = new Date().toISOString().slice(0, 10);
    const totalLembur = this.#requests.reduce((acc, r) => acc + Number(r.tambahan_jam_lembur || 0), 0);
    const cards = [
      { id: 'koreksi', title: 'Koreksi Clock-Out', sub: 'Lupa absen pulang / kendala GPS' },
      { id: 'dinas', title: 'Presensi Dinas Luar', sub: 'Kunjungan klien di luar radius kantor' },
      { id: 'lembur', title: 'Pengajuan Lembur', sub: 'Overtime proyek > 17:00 WIB' }
    ];

    return `
      <div class="figma-form-grid">
        <!-- KOLOM KIRI: FORM KOREKSI -->
        <section class="card">
          <div class="card-header" style="margin-bottom:18px;">
            <h2 class="card-title" style="font-size:13px;text-transform:uppercase;letter-spacing:0.03em;">FORM KOREKSI PRESENSI, DINAS LUAR & LEMBUR</h2>
            <span style="font-size:12px;color:var(--text-muted);">Tersinkronisasi ke verifikasi HRD</span>
          </div>

          <form id="corr-form" class="form-grid" style="gap:16px;">
            <div class="form-group">
              <label class="form-label">Pilih Kategori Koreksi / Aktivitas Presensi</label>
              <input type="hidden" id="corr-kategori" value="${this.#selectedMode === 'lembur' ? 'lembur' : 'koreksi'}" />
              <div class="grid-3" style="gap:10px;">
                ${cards
                  .map(
                    (c) => `
                  <button type="button" class="portal-option corr-cat-btn ${this.#selectedMode === c.id ? 'active' : ''}" data-cat="${c.id}">
                    <div class="portal-option-title">
                      <span class="portal-radio-dot"></span>
                      <span>${c.title}</span>
                    </div>
                    <div class="portal-option-sub">${c.sub}</div>
                  </button>
                `
                  )
                  .join('')}
              </div>
            </div>

            <div class="grid-2" style="gap:12px;">
              <div class="form-group">
                <label class="form-label">Tanggal Presensi Terkait</label>
                ${DatePickerHelper.renderDateSelect({ id: 'corr-tgl', value: this.#selectedTanggal })}
              </div>
              <div class="form-group">
                <label class="form-label" for="corr-jam">Jam Masuk & Pulang Aktual</label>
                <input id="corr-jam" class="form-control" placeholder="08:02 - 19:30 WIB" required />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="corr-lembur">Koreksi / Tambahan Jam Lembur</label>
              <input id="corr-lembur" type="number" step="0.5" min="0" value="0" class="form-control" style="border-color:rgba(195,245,60,0.55);color:var(--brand-primary-lime);font-weight:700;" />
            </div>

            <div class="form-group">
              <label class="form-label" for="corr-alasan">Rincian Aktivitas Kerja / Lokasi Kunjungan Klien</label>
              <textarea id="corr-alasan" class="form-control" rows="3" placeholder="Jelaskan kronologi koreksi jam pulang, lokasi kunjungan, atau aktivitas lembur..." required></textarea>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:4px;">
              <button type="button" class="btn-secondary" id="corr-cancel-btn">× Batal</button>
              <button type="submit" class="btn-lime" id="corr-submit-btn">✈ Kirim Koreksi Presensi</button>
            </div>
          </form>
        </section>

        <!-- KOLOM KANAN: RINGKASAN PROFIL + RIWAYAT + SOP -->
        <div class="figma-stack">
          <section class="card" style="padding:18px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <span class="kpi-label">RINGKASAN PROFIL & JAM KERJA</span>
              <span style="font-size:11.5px;font-weight:700;color:var(--text-primary);">NIP: ${Formatters.escapeHtml(this.#user?.nip || '-')}</span>
            </div>
            <div class="grid-3" style="gap:10px;margin-bottom:10px;">
              <div>
                <div style="font-size:19px;font-weight:800;">168 Jam</div>
                <div style="font-size:11px;color:var(--text-muted);">Jam Reguler</div>
              </div>
              <div>
                <div style="font-size:19px;font-weight:800;color:var(--status-warning-amber);">${totalLembur.toFixed(1)} Jam</div>
                <div style="font-size:11px;color:var(--text-muted);">Total Lembur</div>
              </div>
              <div>
                <div style="font-size:19px;font-weight:800;color:var(--brand-primary-lime);">98.5%</div>
                <div style="font-size:11px;color:var(--text-muted);">Skor Disiplin</div>
              </div>
            </div>
            <div class="seg-bar">
              <div class="seg-part seg-muted" style="width:18%;"></div>
              <div class="seg-part seg-amber" style="width:24%;"></div>
              <div class="seg-part seg-lime" style="width:58%;"></div>
            </div>
          </section>

          <section class="card" style="padding:18px;">
            <div style="margin-bottom:12px;">
              <span class="kpi-label">RIWAYAT KOREKSI, DINAS LUAR & KEAMANAN AKUN</span>
            </div>
            ${
              this.#requests.length
                ? `
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${this.#requests
                  .slice(0, 5)
                  .map(
                    (r) => `
                  <div class="sidebar-list-item">
                    <div style="min-width:0;">
                      <strong>${Formatters.escapeHtml(r.kategori === 'lembur' ? 'Pengajuan Lembur' : 'Koreksi Presensi')} • ${Formatters.escapeHtml(r.alasan?.slice(0, 28) || '-')}</strong>
                      <span class="sub">${Formatters.formatDate(r.tgl_mulai)} • ${Formatters.escapeHtml(r.jam_aktual || '-')} (${r.tambahan_jam_lembur || 0} Jam)</span>
                    </div>
                    ${Formatters.statusBadge(r.status)}
                  </div>
                `
                  )
                  .join('')}
              </div>
            `
                : '<div class="empty-state" style="padding:20px 10px;">Belum ada pengajuan koreksi presensi atau lembur.</div>'
            }
          </section>

          <div class="sop-card">
            <div class="sop-card-title">Ketentuan SOP Koreksi & Dinas Luar</div>
            <p>
              Koreksi jam presensi wajib diajukan maksimal H+2 disertai bukti log kerja. Pengajuan lembur atau dinas luar diverifikasi langsung oleh Admin HRD.
            </p>
          </div>
        </div>
      </div>
    `;
  }

  bindEvents() {
    const statusPill = document.querySelector('#topbar-status-pill');
    const statusText = document.querySelector('#topbar-status-text');
    if (statusPill && statusText) {
      statusPill.className = 'status-live-pill';
      statusText.textContent = `Status Akun: ${this.#user?.tipeIkatan === 'kontrak' ? 'Kontrak' : 'Karyawan Tetap'} • Terverifikasi`;
    }
    const actionsEl = document.querySelector('#topbar-page-actions');
    if (actionsEl) {
      actionsEl.innerHTML = `<button type="button" class="btn-secondary btn-sm" id="btn-back-dash">← Kembali ke Dashboard</button>`;
      actionsEl.querySelector('#btn-back-dash')?.addEventListener('click', () => this.#navigate?.('/dashboard'));
    }

    DatePickerHelper.bindDateSelect(this.container, 'corr-tgl', (val) => {
      this.#selectedTanggal = val;
    });

    this.container.querySelectorAll('.corr-cat-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.#selectedMode = btn.dataset.cat;
        this.mount();
      });
    });

    this.container.querySelector('#corr-cancel-btn')?.addEventListener('click', () => {
      this.#navigate?.('/dashboard');
    });

    const form = this.container.querySelector('#corr-form');
    const btn = this.container.querySelector('#corr-submit-btn');

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      btn.disabled = true;
      try {
        const tgl = this.container.querySelector('#corr-tgl').value;
        await this.#api.post('/leaves', {
          kategori: this.container.querySelector('#corr-kategori').value,
          tglMulai: tgl,
          tglSelesai: tgl,
          jamAktual: this.container.querySelector('#corr-jam').value,
          tambahanJamLembur: Number(this.container.querySelector('#corr-lembur').value || 0),
          alasan: this.container.querySelector('#corr-alasan').value
        });
        Toast.success('Koreksi presensi berhasil dikirim!');
        await this.loadAndMount();
      } catch (err) {
        Toast.error(err.message);
      } finally {
        btn.disabled = false;
      }
    });
  }
}
