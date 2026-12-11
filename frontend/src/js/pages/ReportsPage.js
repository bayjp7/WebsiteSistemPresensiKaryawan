import { BaseComponent } from '../components/BaseComponent.js';
import { DatePickerHelper } from '../components/DatePickerHelper.js';
import { ReportDocumentBuilder } from '../components/ReportDocumentBuilder.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 06 - Rekapitulasi & Ekspor Laporan Presensi (Figma 1:1 + PDF Berkop Resmi & Excel Payroll).
 */
export class ReportsPage extends BaseComponent {
  #api;
  #modal;
  #summary = { baris: [] };
  #divisions = [];
  #filters = { periode: '2026-10', divisionKode: 'semua', hariKerjaEfektif: 22, search: '' };

  constructor(selector, { api, modal }) {
    super(selector);
    this.#api = api;
    this.#modal = modal;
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

  #getFilteredRows() {
    const q = this.#filters.search.trim().toLowerCase();
    const rows = this.#summary.baris || [];
    if (!q) return rows;
    return rows.filter(
      (r) =>
        (r.nama || '').toLowerCase().includes(q) ||
        (r.nip || '').toLowerCase().includes(q) ||
        (r.divisi || '').toLowerCase().includes(q)
    );
  }

  render() {
    const s = this.#summary;
    const allRows = s.baris || [];
    const rows = this.#getFilteredRows();

    const totalHadir = allRows.reduce((acc, r) => acc + Number(r.hadirHari || 0), 0);
    const totalTelat = allRows.reduce((acc, r) => acc + Number(r.terlambatKali || 0), 0);
    const totalIzin = allRows.reduce((acc, r) => acc + Number(r.izinHari || 0), 0);
    const avgPct = allRows.length
      ? (allRows.reduce((acc, r) => acc + Number(r.persentase || 0), 0) / allRows.length).toFixed(1)
      : '0.0';
    const onTimeRatio = totalHadir ? (((totalHadir - totalTelat) / totalHadir) * 100).toFixed(1) : '100.0';
    const telatRatio = totalHadir ? ((totalTelat / totalHadir) * 100).toFixed(1) : '0.0';

    return `
      <!-- 4 KPI CARDS (FIGMA 06) -->
      <div class="grid-4" style="margin-bottom:18px;">
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">TINGKAT KEHADIRAN</span>
            <span class="badge badge-lime" style="font-size:10px;">${Number(avgPct) >= 85 ? 'Sangat Baik' : 'Perlu Evaluasi'}</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${avgPct}%</span>
            <span class="kpi-unit">Bulan Ini</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">HADIR TEPAT WAKTU</span>
            <span class="badge badge-lime" style="font-size:10px;">${onTimeRatio}% On Time</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${totalHadir}</span>
            <span class="kpi-unit">Sesi Masuk</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">TERLAMBAT MASUK</span>
            <span class="badge badge-amber" style="font-size:10px;">${telatRatio}% Rasio</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${totalTelat}</span>
            <span class="kpi-unit">Sesi Terdata</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">IZIN, SAKIT & CUTI</span>
            <span class="badge badge-purple" style="font-size:10px;">${s.jumlahKaryawan ?? allRows.length} Karyawan</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${totalIzin}</span>
            <span class="kpi-unit">Hari Tercatat</span>
          </div>
        </div>
      </div>

      <section class="card">
        <div class="card-header">
          <div class="filter-bar no-print">
            ${DatePickerHelper.renderMonthSelect({ id: 'rep-periode', value: this.#filters.periode, allowEmpty: false, compact: true })}
            <select id="rep-div" class="form-control">
              <option value="semua">Semua Divisi (${this.#divisions.length})</option>
              ${this.#divisions
                .map(
                  (d) => `<option value="${Formatters.escapeHtml(d.kode)}" ${this.#filters.divisionKode === d.kode ? 'selected' : ''}>${Formatters.escapeHtml(d.kode)} — ${Formatters.escapeHtml(d.nama)}</option>`
                )
                .join('')}
            </select>
            <input id="rep-search" class="form-control" style="min-width:190px;" placeholder="🔍 Cari nama atau NIP..." value="${Formatters.escapeHtml(this.#filters.search)}" />
          </div>
          <div class="filter-bar">
            <span class="badge badge-sky" style="padding:7px 12px;border-radius:8px;font-size:12px;">📅 ${s.hariKerjaEfektif ?? 22} Hari Kerja Efektif</span>
          </div>
        </div>

        ${
          rows.length
            ? `
          <div class="figma-table-wrap">
            <table class="figma-table">
              <thead>
                <tr>
                  <th>KARYAWAN</th>
                  <th>NIP</th>
                  <th>DIVISI</th>
                  <th>HADIR</th>
                  <th>TERLAMBAT</th>
                  <th>IZIN / SKD</th>
                  <th>TOTAL JAM</th>
                  <th>PERSENTASE KEHADIRAN</th>
                </tr>
              </thead>
              <tbody>
                ${rows
                  .map((r) => {
                    const pct = Math.min(100, Number(r.persentase || 0));
                    const isLow = pct < 90;
                    return `
                      <tr>
                        <td>
                          <div style="display:flex;align-items:center;gap:10px;">
                            <div class="avatar-table">${Formatters.initials(r.nama)}</div>
                            <div>
                              <strong>${Formatters.escapeHtml(r.nama)}</strong>
                            </div>
                          </div>
                        </td>
                        <td style="font-variant-numeric:tabular-nums;">${Formatters.escapeHtml(r.nip)}</td>
                        <td style="color:var(--text-secondary);">${Formatters.escapeHtml(r.divisi)}</td>
                        <td><strong style="color:var(--brand-primary-lime);">${r.hadirHari} Hari</strong></td>
                        <td style="color:${r.terlambatKali > 0 ? 'var(--status-warning-amber)' : 'var(--text-secondary)'};">${r.terlambatKali} Kali</td>
                        <td style="color:${r.izinHari > 0 ? '#C084FC' : 'var(--text-secondary)'};">${r.izinHari} Hari</td>
                        <td><strong>${r.totalJam} Jam</strong></td>
                        <td>
                          <div class="inline-progress-cell">
                            <div class="inline-progress-track">
                              <div class="inline-progress-fill ${isLow ? 'amber' : ''}" style="width:${pct}%;"></div>
                            </div>
                            <span class="badge ${isLow ? 'badge-amber' : 'badge-lime'}" style="font-size:11px;min-width:54px;justify-content:center;">${r.persentase}%</span>
                          </div>
                        </td>
                      </tr>
                    `;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
          <div style="margin-top:10px;font-size:11.5px;color:var(--text-muted);">
            Akumulasi ${s.jumlahKaryawan ?? rows.length} Karyawan: ${s.akumulasiJamKerja ?? 0} Jam Kerja (Rata-rata ${s.rataRataJamPerKaryawan ?? 0} Jam/Karyawan) • Periode ${Formatters.escapeHtml(s.periode || this.#filters.periode)}
          </div>
        `
            : '<div class="empty-state">Belum ada data rekap pada periode ini.</div>'
        }
      </section>
    `;
  }

  bindEvents() {
    const statusPill = document.querySelector('#topbar-status-pill');
    const statusText = document.querySelector('#topbar-status-text');
    if (statusPill && statusText) {
      statusPill.className = 'status-live-pill';
      statusText.textContent = `Periode Rekap: ${this.#filters.periode}`;
    }

    const actionsEl = document.querySelector('#topbar-page-actions');
    if (actionsEl) {
      actionsEl.innerHTML = `
        <button type="button" class="btn-secondary btn-sm no-print" id="btn-export-excel">↓ Ekspor Excel</button>
        <button type="button" class="btn-lime btn-sm no-print" id="btn-export-pdf">📄 Unduh Laporan PDF</button>
      `;
      actionsEl.querySelector('#btn-export-excel')?.addEventListener('click', async () => {
        try {
          const q = new URLSearchParams({
            periode: this.#filters.periode,
            divisionKode: this.#filters.divisionKode,
            hariKerjaEfektif: String(this.#filters.hariKerjaEfektif)
          }).toString();
          const res = await this.#api.get(`/reports/export/excel?${q}`);
          Formatters.downloadCsv(res.data.filename, res.data.headers, res.data.rows);
          Toast.success('File rekap Excel (.csv) berhasil diunduh.');
        } catch (err) {
          Toast.error(err.message);
        }
      });
      actionsEl.querySelector('#btn-export-pdf')?.addEventListener('click', async () => {
        try {
          const q = new URLSearchParams({
            periode: this.#filters.periode,
            divisionKode: this.#filters.divisionKode,
            hariKerjaEfektif: String(this.#filters.hariKerjaEfektif)
          }).toString();
          const res = await this.#api.get(`/reports/export/pdf?${q}`);
          this.#openOfficialPdfPreviewModal(res.data);
        } catch (err) {
          Toast.error(err.message);
        }
      });
    }

    DatePickerHelper.bindMonthSelect(this.container, 'rep-periode', (val) => {
      this.#filters.periode = val || '2026-10';
      this.loadAndMount();
    });
    this.container.querySelector('#rep-div')?.addEventListener('change', (e) => {
      this.#filters.divisionKode = e.target.value;
      this.loadAndMount();
    });
    this.container.querySelector('#rep-search')?.addEventListener('input', (e) => {
      this.#filters.search = e.target.value;
      this.mount();
      const input = this.container.querySelector('#rep-search');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    });
  }

  #openOfficialPdfPreviewModal(pdfData) {
    const previewHtml = ReportDocumentBuilder.buildBodyHtml(pdfData, this.#filters.divisionKode);
    this.#modal?.open({
      title: 'Pratinjau Laporan Resmi PDF (Siap Cetak A4)',
      subtitle: `${pdfData.filename} • Kop Instansi FIK UPNVJ & Blok Pengesahan HRD`,
      wide: true,
      bodyHtml: `
        <div class="form-grid" style="gap:16px;">
          ${previewHtml}
          <div class="modal-footer-center">
            <button type="button" class="btn-secondary" id="pdf-close-btn">× Tutup</button>
            <button type="button" class="btn-lime" id="pdf-print-now-btn">🖨 Cetak / Simpan sebagai PDF (A4)</button>
          </div>
        </div>
      `,
      onMounted: (bodyEl, modal) => {
        bodyEl.querySelector('#pdf-close-btn')?.addEventListener('click', () => modal.close());
        bodyEl.querySelector('#pdf-print-now-btn')?.addEventListener('click', () => {
          ReportDocumentBuilder.printOfficialDocument(pdfData, this.#filters.divisionKode);
        });
      }
    });
  }
}
