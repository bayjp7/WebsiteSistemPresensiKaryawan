import { BaseComponent } from '../components/BaseComponent.js';
import { DatePickerHelper } from '../components/DatePickerHelper.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 02B Full - Riwayat & Detail Log Presensi Karyawan (Figma 1:1).
 */
export class EmployeeHistoryPage extends BaseComponent {
  #api;
  #modal;
  #navigate;
  #rows = [];
  #filters = { bulan: '', status: 'semua' };

  constructor(selector, { api, modal, navigate }) {
    super(selector);
    this.#api = api;
    this.#modal = modal;
    this.#navigate = navigate;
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
      <div class="grid-4" style="margin-bottom:18px;">
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">TOTAL LOG TERDATA</span>
            <span class="badge badge-muted" style="font-size:10px;">Arsip GPS</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${this.#rows.length}</span>
            <span class="kpi-unit">Sesi</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">TEPAT WAKTU</span>
            <span class="badge badge-lime" style="font-size:10px;">Disiplin Baik</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value" style="color:var(--brand-primary-lime);">${tepat}</span>
            <span class="kpi-unit">Sesi</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">DINAS LUAR / HYBRID</span>
            <span class="badge badge-sky" style="font-size:10px;">Terverifikasi</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${dinas}</span>
            <span class="kpi-unit">Sesi</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">TERLAMBAT</span>
            <span class="badge badge-amber" style="font-size:10px;">Perlu Perhatian</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value" style="color:var(--status-warning-amber);">${telat}</span>
            <span class="kpi-unit">Kali</span>
          </div>
        </div>
      </div>

      <section class="card">
        <div class="card-header">
          <div class="filter-bar">
            ${DatePickerHelper.renderMonthSelect({ id: 'hist-bulan', value: this.#filters.bulan, allowEmpty: true, compact: true })}
            <select id="hist-status" class="form-control">
              <option value="semua" ${this.#filters.status === 'semua' ? 'selected' : ''}>Semua Status</option>
              <option value="tepat_waktu" ${this.#filters.status === 'tepat_waktu' ? 'selected' : ''}>Tepat Waktu</option>
              <option value="terlambat" ${this.#filters.status === 'terlambat' ? 'selected' : ''}>Terlambat</option>
              <option value="dinas_luar" ${this.#filters.status === 'dinas_luar' ? 'selected' : ''}>Dinas Luar</option>
            </select>
            <button type="button" class="btn-secondary btn-sm" id="hist-reset-btn">Reset</button>
          </div>
          <div class="pill-tabs">
            ${[
              ['semua', `Semua (${this.#rows.length})`],
              ['tepat_waktu', `Tepat Waktu (${tepat})`],
              ['terlambat', `Terlambat (${telat})`]
            ]
              .map(
                ([val, label]) => `
              <button type="button" class="pill-tab-btn ${this.#filters.status === val ? 'active' : ''}" data-hist-tab="${val}">${label}</button>
            `
              )
              .join('')}
          </div>
        </div>

        ${
          this.#rows.length
            ? `
          <div class="figma-table-wrap">
            <table class="figma-table">
              <thead>
                <tr>
                  <th>TANGGAL & KODE SESI</th>
                  <th>CLOCK IN</th>
                  <th>CLOCK OUT</th>
                  <th>DURASI KERJA</th>
                  <th>VALIDASI GPS</th>
                  <th>STATUS</th>
                  <th>AKSI</th>
                </tr>
              </thead>
              <tbody>
                ${this.#rows
                  .map(
                    (r, idx) => `
                  <tr>
                    <td>
                      <strong>${Formatters.formatDate(r.tanggal)}</strong><br/>
                      <span style="font-size:11px;color:var(--text-muted);">${Formatters.escapeHtml(r.kode_sesi || '-')}</span>
                    </td>
                    <td><strong style="color:var(--brand-primary-lime);">${Formatters.formatTime(r.clock_in)}</strong></td>
                    <td style="color:var(--text-secondary);">${Formatters.formatTime(r.clock_out)}</td>
                    <td style="color:var(--text-secondary);">${Formatters.formatDuration(r.clock_in, r.clock_out)}</td>
                    <td style="color:var(--text-secondary);">${Formatters.escapeHtml(r.lokasi_label || 'FIK UPNVJ')} (${r.jarak_meter ?? 0}m)</td>
                    <td>${Formatters.statusBadge(r.status)}</td>
                    <td>
                      <button type="button" class="btn-secondary btn-sm btn-detail-log" data-index="${idx}">
                        Detail GPS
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
    const actionsEl = document.querySelector('#topbar-page-actions');
    if (actionsEl) {
      actionsEl.innerHTML = `<button type="button" class="btn-secondary btn-sm" id="btn-back-dash">← Kembali ke Dashboard</button>`;
      actionsEl.querySelector('#btn-back-dash')?.addEventListener('click', () => this.#navigate?.('/dashboard'));
    }

    DatePickerHelper.bindMonthSelect(this.container, 'hist-bulan', (val) => {
      this.#filters.bulan = val;
      this.loadAndMount();
    });
    this.container.querySelector('#hist-status')?.addEventListener('change', (e) => {
      this.#filters.status = e.target.value;
      this.loadAndMount();
    });
    this.container.querySelectorAll('[data-hist-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.#filters.status = btn.dataset.histTab;
        this.loadAndMount();
      });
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
          title: `Detail Validasi GPS & Presensi`,
          subtitle: `Sesi ${row.kode_sesi || '-'} • ${Formatters.formatDate(row.tanggal)}`,
          bodyHtml: `
            <div class="form-grid">
              <div class="grid-2">
                <div class="form-group">
                  <span class="form-label">Clock-In</span>
                  <div class="form-control">${Formatters.formatTime(row.clock_in)}</div>
                </div>
                <div class="form-group">
                  <span class="form-label">Clock-Out</span>
                  <div class="form-control">${Formatters.formatTime(row.clock_out)}</div>
                </div>
              </div>
              <div class="form-group">
                <span class="form-label">Titik Koordinat Presensi & Jarak Geofence</span>
                <div class="form-control">${Formatters.escapeHtml(row.lokasi_label || 'FIK UPNVJ')} (${row.lat ?? '-'}, ${row.lng ?? '-'}) • Jarak: ${row.jarak_meter ?? 0}m</div>
              </div>
              <div class="grid-2">
                <div class="form-group">
                  <span class="form-label">Status Kehadiran</span>
                  <div class="form-control">${Formatters.statusBadge(row.status)}</div>
                </div>
                <div class="form-group">
                  <span class="form-label">Keterlambatan</span>
                  <div class="form-control">${row.keterlambatan_menit || 0} Menit</div>
                </div>
              </div>
              <div class="form-group">
                <span class="form-label">Catatan Karyawan / HRD</span>
                <div class="form-control">${Formatters.escapeHtml(row.catatan_hrd || row.catatan_karyawan || 'Tidak ada catatan.')}</div>
              </div>
            </div>
          `
        });
      });
    });
  }
}
