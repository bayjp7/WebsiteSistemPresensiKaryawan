import { BaseComponent } from '../components/BaseComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 06 - Rekapitulasi & Ekspor Laporan Bulanan (RekapLaporan OOP: Map, Set, Array).
 */
export class ReportsPage extends BaseComponent {
  #api;
  #summary = { baris: [] };
  #divisions = [];
  #filters = { periode: '2026-10', divisionKode: 'semua', hariKerjaEfektif: 22 };

  constructor(selector, { api }) {
    super(selector);
    this.#api = api;
  }

  async loadAndMount() {
    try {
      const q = new URLSearchParams({
        periode: this.#filters.periode,
        divisionKode: this.#filters.divisionKode,
        hariKerjaEfektif: String(this.#filters.hariKerjaEfektif)
      }).toString();

      const [repRes, divRes] = await Promise.all([
        this.#api.get(`/reports/recap?${q}`),
        this.#api.get('/divisions')
      ]);
      this.#summary = repRes.data || { baris: [] };
      this.#divisions = divRes.data || [];
    } catch (err) {
      Toast.error(err.message);
    }
    this.mount();
  }

  render() {
    const s = this.#summary;
    const rows = s.baris || [];

    return `
      <div class="grid-4" style="margin-bottom:18px;">
        <div class="kpi-card">
          <span class="kpi-label">Periode Rekap</span>
          <div class="kpi-value" style="font-size:20px;">${Formatters.escapeHtml(s.periode || this.#filters.periode)}</div>
          <span class="kpi-meta">${s.hariKerjaEfektif ?? 22} hari kerja efektif</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Total Karyawan Unik (Set)</span>
          <div class="kpi-value">${s.jumlahKaryawan ?? 0}</div>
          <span class="kpi-meta">${s.totalDivisi ?? 0} divisi terdaftar (Map)</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Akumulasi Jam Kerja</span>
          <div class="kpi-value" style="color:var(--brand-primary-lime);">${s.akumulasiJamKerja ?? 0} <span style="font-size:14px;">Jam</span></div>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Rata-rata Jam / Karyawan</span>
          <div class="kpi-value">${s.rataRataJamPerKaryawan ?? 0} <span style="font-size:14px;">Jam</span></div>
        </div>
      </div>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Rekapitulasi Kehadiran Bulanan (Layar 06)</h2>
            <p class="card-subtitle">Sumber data: SQL View <code>v_monthly_attendance_recap</code> + Interface <code>Exportable</code></p>
          </div>
          <div class="filter-bar no-print">
            <input type="month" id="rep-periode" class="form-control" value="${Formatters.escapeHtml(this.#filters.periode)}" />
            <select id="rep-div" class="form-control">
              <option value="semua">Semua Divisi</option>
              ${this.#divisions
                .map(
                  (d) => `<option value="${Formatters.escapeHtml(d.kode)}" ${this.#filters.divisionKode === d.kode ? 'selected' : ''}>${Formatters.escapeHtml(d.kode)}</option>`
                )
                .join('')}
            </select>
            <button type="button" class="btn-secondary btn-sm" id="btn-export-excel">Ekspor Excel (CSV)</button>
            <button type="button" class="btn-lime btn-sm" id="btn-export-pdf">Cetak / PDF Resmi</button>
          </div>
        </div>

        ${
          rows.length
            ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Karyawan</th>
                  <th>NIP</th>
                  <th>Divisi</th>
                  <th>Hadir</th>
                  <th>Terlambat</th>
                  <th>Izin / Cuti</th>
                  <th>Total Jam</th>
                  <th>Persentase</th>
                </tr>
              </thead>
              <tbody>
                ${rows
                  .map(
                    (r) => `
                  <tr>
                    <td><strong>${Formatters.escapeHtml(r.nama)}</strong></td>
                    <td><code>${Formatters.escapeHtml(r.nip)}</code></td>
                    <td>${Formatters.escapeHtml(r.divisi)}</td>
                    <td>${r.hadirHari} Hari</td>
                    <td>${r.terlambatKali} Kali</td>
                    <td>${r.izinHari} Hari</td>
                    <td>${r.totalJam} Jam</td>
                    <td><span class="badge ${r.persentase >= 80 ? 'badge-lime' : 'badge-amber'}">${r.persentase}%</span></td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `
            : '<div class="empty-state">Belum ada data rekap pada periode ini.</div>'
        }
      </section>
    `;
  }

  bindEvents() {
    this.container.querySelector('#rep-periode')?.addEventListener('change', (e) => {
      this.#filters.periode = e.target.value || '2026-10';
      this.loadAndMount();
    });
    this.container.querySelector('#rep-div')?.addEventListener('change', (e) => {
      this.#filters.divisionKode = e.target.value;
      this.loadAndMount();
    });

    this.container.querySelector('#btn-export-excel')?.addEventListener('click', async () => {
      try {
        const q = new URLSearchParams(this.#filters).toString();
        const res = await this.#api.get(`/reports/export/excel?${q}`);
        Formatters.downloadCsv(res.data.filename, res.data.headers, res.data.rows);
        Toast.success('File rekap Excel (.csv) berhasil diunduh.');
      } catch (err) {
        Toast.error(err.message);
      }
    });

    this.container.querySelector('#btn-export-pdf')?.addEventListener('click', async () => {
      try {
        const q = new URLSearchParams(this.#filters).toString();
        await this.#api.get(`/reports/export/pdf?${q}`);
        window.print();
      } catch (err) {
        Toast.error(err.message);
      }
    });
  }
}
