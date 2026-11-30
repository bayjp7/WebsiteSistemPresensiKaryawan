import { BaseComponent } from '../components/BaseComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 02B - Riwayat & Detail Log Presensi Karyawan.
 */
export class EmployeeHistoryPage extends BaseComponent {
  #api;
  #modal;
  #rows = [];
  #filters = { bulan: '', status: 'semua' };

  constructor(selector, { api, modal }) {
    super(selector);
    this.#api = api;
    this.#modal = modal;
  }

  async loadAndMount() {
    try {
      const params = new URLSearchParams();
      if (this.#filters.bulan) params.set('bulan', this.#filters.bulan);
      if (this.#filters.status !== 'semua') params.set('status', this.#filters.status);
      const res = await this.#api.get(`/attendances/my?${params.toString()}`);
      this.#rows = res.data || [];
    } catch (err) {
      Toast.error(err.message);
    }
    this.mount();
  }

  render() {
    const tepat = this.#rows.filter((r) => r.status === 'tepat_waktu').length;
    const telat = this.#rows.filter((r) => r.status === 'terlambat').length;
    const dinas = this.#rows.filter((r) => r.status === 'dinas_luar').length;

    return `
      <div class="grid-3" style="margin-bottom:18px;">
        <div class="kpi-card">
          <span class="kpi-label">Total Log Ditampilkan</span>
          <div class="kpi-value">${this.#rows.length}</div>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Tepat Waktu / Dinas Luar</span>
          <div class="kpi-value" style="color:var(--brand-primary-lime);">${tepat + dinas}</div>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Terlambat</span>
          <div class="kpi-value" style="color:var(--status-warning-amber);">${telat}</div>
        </div>
      </div>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Riwayat Log Presensi Pribadi</h2>
            <p class="card-subtitle">Filter per bulan atau status kehadiran</p>
          </div>
          <div class="filter-bar">
            <input type="month" id="hist-bulan" class="form-control" value="${Formatters.escapeHtml(this.#filters.bulan)}" />
            <select id="hist-status" class="form-control">
              <option value="semua" ${this.#filters.status === 'semua' ? 'selected' : ''}>Semua Status</option>
              <option value="tepat_waktu" ${this.#filters.status === 'tepat_waktu' ? 'selected' : ''}>Tepat Waktu</option>
              <option value="terlambat" ${this.#filters.status === 'terlambat' ? 'selected' : ''}>Terlambat</option>
              <option value="dinas_luar" ${this.#filters.status === 'dinas_luar' ? 'selected' : ''}>Dinas Luar</option>
            </select>
            <button type="button" class="btn-secondary btn-sm" id="hist-reset-btn">Reset</button>
          </div>
        </div>

        ${
          this.#rows.length
            ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Kode Sesi</th>
                  <th>Tanggal</th>
                  <th>Clock-In</th>
                  <th>Clock-Out</th>
                  <th>Jarak GPS</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${this.#rows
                  .map(
                    (r, idx) => `
                  <tr>
                    <td><code>${Formatters.escapeHtml(r.kode_sesi || '-')}</code></td>
                    <td>${Formatters.formatDate(r.tanggal)}</td>
                    <td>${Formatters.formatTime(r.clock_in)}</td>
                    <td>${Formatters.formatTime(r.clock_out)}</td>
                    <td>${r.jarak_meter ?? 0} m</td>
                    <td>${Formatters.statusBadge(r.status)}</td>
                    <td>
                      <button type="button" class="btn-secondary btn-sm btn-detail-log" data-index="${idx}">
                        Detail
                      </button>
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `
            : '<div class="empty-state">Tidak ada riwayat presensi untuk filter yang dipilih.</div>'
        }
      </section>
    `;
  }

  bindEvents() {
    this.container.querySelector('#hist-bulan')?.addEventListener('change', (e) => {
      this.#filters.bulan = e.target.value;
      this.loadAndMount();
    });
    this.container.querySelector('#hist-status')?.addEventListener('change', (e) => {
      this.#filters.status = e.target.value;
      this.loadAndMount();
    });
    this.container.querySelector('#hist-reset-btn')?.addEventListener('click', () => {
      this.#filters = { bulan: '', status: 'semua' };
      this.loadAndMount();
    });

    this.container.querySelectorAll('.btn-detail-log').forEach((btn) => {
      btn.addEventListener('click', () => {
        const row = this.#rows[Number(btn.dataset.index)];
        if (!row) return;
        this.#modal.open({
          title: `Detail Presensi ${row.kode_sesi || ''}`,
          bodyHtml: `
            <div class="form-grid">
              <div class="card-elevated">
                <div><strong>Tanggal:</strong> ${Formatters.formatDate(row.tanggal)}</div>
                <div><strong>Status:</strong> ${Formatters.statusBadge(row.status)} (${row.keterlambatan_menit || 0} menit telat)</div>
                <div><strong>Clock-In:</strong> ${Formatters.formatTime(row.clock_in)}</div>
                <div><strong>Clock-Out:</strong> ${Formatters.formatTime(row.clock_out)}</div>
                <div><strong>Lokasi:</strong> ${Formatters.escapeHtml(row.lokasi_label || '-')}</div>
                <div><strong>Koordinat:</strong> ${row.lat ?? '-'}, ${row.lng ?? '-'} (Jarak ${row.jarak_meter ?? 0}m)</div>
                <div><strong>Catatan Karyawan:</strong> ${Formatters.escapeHtml(row.catatan_karyawan || '-')}</div>
                <div><strong>Catatan HRD:</strong> ${Formatters.escapeHtml(row.catatan_hrd || '-')}</div>
              </div>
            </div>
          `
        });
      });
    });
  }
}
