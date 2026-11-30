import { BaseComponent } from '../components/BaseComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 10 - Pengajuan Koreksi Presensi & Lembur (Subclass KoreksiPresensi).
 */
export class CorrectionPage extends BaseComponent {
  #api;
  #requests = [];

  constructor(selector, { api }) {
    super(selector);
    this.#api = api;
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
    return `
      <div class="grid-2">
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Form Koreksi Presensi & Lembur</h2>
              <p class="card-subtitle">Ajukan perbaikan jam masuk/pulang jika lupa Clock-Out atau lembur proyek</p>
            </div>
          </div>

          <form id="corr-form" class="form-grid">
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label" for="corr-kategori">Jenis Pengajuan</label>
                <select id="corr-kategori" class="form-control">
                  <option value="koreksi">Koreksi Jam Presensi</option>
                  <option value="lembur">Klaim Jam Lembur</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="corr-tgl">Tanggal Kejadian</label>
                <input id="corr-tgl" type="date" class="form-control" value="${todayIso}" required />
              </div>
            </div>

            <div class="grid-2">
              <div class="form-group">
                <label class="form-label" for="corr-jam">Jam Aktual Masuk - Pulang</label>
                <input id="corr-jam" class="form-control" placeholder="Contoh: 08:02 - 19:30 WIB" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="corr-lembur">Tambahan Jam Lembur</label>
                <input id="corr-lembur" type="number" step="0.5" min="0" value="0" class="form-control" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="corr-alasan">Alasan / Deskripsi Tugas</label>
              <textarea id="corr-alasan" class="form-control" rows="3" placeholder="Jelaskan kronologi koreksi atau pekerjaan lembur..." required></textarea>
            </div>

            <button type="submit" class="btn-lime" id="corr-submit-btn">Kirim Koreksi ke HRD</button>
          </form>
        </section>

        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Riwayat Koreksi & Lembur</h2>
              <p class="card-subtitle">Status verifikasi oleh Admin HRD</p>
            </div>
          </div>

          ${
            this.#requests.length
              ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Tipe</th>
                    <th>Tanggal</th>
                    <th>Jam Aktual</th>
                    <th>Lembur</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${this.#requests
                    .map(
                      (r) => `
                    <tr>
                      <td>${Formatters.kategoriBadge(r.kategori)}</td>
                      <td>${Formatters.formatDate(r.tgl_mulai)}</td>
                      <td>${Formatters.escapeHtml(r.jam_aktual || '-')}</td>
                      <td>${r.tambahan_jam_lembur || 0} Jam</td>
                      <td>${Formatters.statusBadge(r.status)}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          `
              : '<div class="empty-state">Belum ada pengajuan koreksi presensi atau lembur.</div>'
          }
        </section>
      </div>
    `;
  }

  bindEvents() {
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
