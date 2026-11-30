import { BaseComponent } from '../components/BaseComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 03 (Monitoring HRD, Kontrol Mode WFO/Hybrid/WFH, Konfirmasi Hybrid) & Layar 03B (Verifikasi Presensi).
 */
export class HrdDashboardPage extends BaseComponent {
  #api;
  #modal;
  #data = { kpi: {}, config: null, logs: [], pendingHybridRequests: [] };
  #divisions = [];
  #filters = { tanggal: '', status: 'semua', divisionId: 'semua' };

  constructor(selector, { api, modal }) {
    super(selector);
    this.#api = api;
    this.#modal = modal;
  }

  async loadAndMount() {
    try {
      const params = new URLSearchParams();
      if (this.#filters.tanggal) params.set('tanggal', this.#filters.tanggal);
      if (this.#filters.status !== 'semua') params.set('status', this.#filters.status);
      if (this.#filters.divisionId !== 'semua') params.set('divisionId', this.#filters.divisionId);

      const [monRes, divRes] = await Promise.all([
        this.#api.get(`/attendances/monitoring?${params.toString()}`),
        this.#api.get('/divisions')
      ]);
      this.#data = monRes.data || { kpi: {}, config: null, logs: [], pendingHybridRequests: [] };
      this.#divisions = divRes.data || [];
    } catch (err) {
      Toast.error(err.message);
    }
    this.mount();
  }

  render() {
    const { kpi, logs, pendingHybridRequests = [] } = this.#data;
    const activePolicy = kpi.kebijakanAktif || 'wfo_ketat';

    return `
      <section class="card" style="margin-bottom:18px;">
        <div class="card-header" style="margin-bottom:12px;">
          <div>
            <h2 class="card-title">Kontrol Mode Presensi Karyawan (Terintegrasi Real-Time)</h2>
            <p class="card-subtitle">Perubahan mode di sini otomatis mengubah panel Presensi GPS seluruh karyawan</p>
          </div>
          ${Formatters.statusBadge(activePolicy)}
        </div>
        <div class="grid-3" style="gap:12px;">
          <button type="button" class="portal-option hr-policy-btn ${activePolicy === 'wfo_ketat' ? 'active' : ''}" data-policy="wfo_ketat">
            <div class="portal-option-title"><span class="portal-radio-dot"></span><span>WFO Ketat</span></div>
            <div class="portal-option-sub">Karyawan wajib presensi GPS di dalam radius kantor</div>
          </button>
          <button type="button" class="portal-option hr-policy-btn ${activePolicy === 'hybrid_dinas_luar' ? 'active' : ''}" data-policy="hybrid_dinas_luar">
            <div class="portal-option-title"><span class="portal-radio-dot"></span><span>Hybrid (Konfirmasi HRD)</span></div>
            <div class="portal-option-sub">Bisa Di Kantor, Dinas Luar, atau Di Rumah (luar kantor wajib konfirmasi HRD)</div>
          </button>
          <button type="button" class="portal-option hr-policy-btn ${activePolicy === 'darurat_wfh' ? 'active' : ''}" data-policy="darurat_wfh">
            <div class="portal-option-title"><span class="portal-radio-dot"></span><span>WFH</span></div>
            <div class="portal-option-sub">Otomatis mengubah panel karyawan ke mode WFH bebas radius</div>
          </button>
        </div>
      </section>

      ${
        pendingHybridRequests.length
          ? `
        <section class="card" style="margin-bottom:18px;border-color:rgba(245,158,11,0.4);">
          <div class="card-header">
            <div>
              <h2 class="card-title" style="color:var(--status-warning-amber);">Konfirmasi Izin Mode Hybrid Menunggu (${pendingHybridRequests.length})</h2>
              <p class="card-subtitle">Karyawan belum bisa presensi GPS dari luar kantor sebelum Anda mengonfirmasi permintaan ini</p>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Karyawan</th>
                  <th>Tanggal</th>
                  <th>Tipe Hybrid</th>
                  <th>Alasan / Lokasi Tugas</th>
                  <th>Konfirmasi HRD</th>
                </tr>
              </thead>
              <tbody>
                ${pendingHybridRequests
                  .map(
                    (h) => `
                  <tr>
                    <td>
                      <strong>${Formatters.escapeHtml(h.employee?.nama || '-')}</strong><br/>
                      <span style="font-size:11px;color:var(--text-muted);">${Formatters.escapeHtml(h.employee?.nip || '')} • ${Formatters.escapeHtml(h.employee?.division?.kode || '-')}</span>
                    </td>
                    <td>${Formatters.formatDate(h.tgl_mulai)}</td>
                    <td>${Formatters.statusBadge(h.jam_aktual || 'HYBRID_DINAS')}</td>
                    <td>${Formatters.escapeHtml(h.alasan)}</td>
                    <td>
                      <div style="display:flex;gap:6px;">
                        <button type="button" class="btn-lime btn-sm btn-hyb-approve" data-id="${h.id}">Konfirmasi</button>
                        <button type="button" class="btn-danger btn-sm btn-hyb-reject" data-id="${h.id}">Tolak</button>
                      </div>
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </section>
      `
          : ''
      }

      <div class="grid-4" style="margin-bottom:18px;">
        <div class="kpi-card">
          <span class="kpi-label">Karyawan Aktif</span>
          <div class="kpi-value">${kpi.totalKaryawanAktif ?? 0}</div>
          <span class="kpi-meta">Sedang cuti: ${kpi.sedangCuti ?? 0} orang</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Hadir Tepat Waktu</span>
          <div class="kpi-value" style="color:var(--brand-primary-lime);">${kpi.tepatWaktu ?? 0}</div>
          <span class="kpi-meta">Tanggal ref: ${Formatters.formatDate(kpi.tanggalReferensi)}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Terlambat / Dinas Luar</span>
          <div class="kpi-value" style="color:var(--status-warning-amber);">${(kpi.terlambat ?? 0) + (kpi.dinasLuar ?? 0)}</div>
          <span class="kpi-meta">${kpi.terlambat ?? 0} terlambat • ${kpi.dinasLuar ?? 0} dinas luar</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Antrean Approval HRD</span>
          <div class="kpi-value" style="color:var(--status-info-sky);">${kpi.pengajuanMenunggu ?? 0}</div>
          <span class="kpi-meta">${kpi.hybridMenunggu ?? 0} izin mode Hybrid menunggu</span>
        </div>
      </div>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Live Stream Presensi Karyawan</h2>
            <p class="card-subtitle">Klik "Verifikasi (03B)" untuk meninjau koordinat GPS dan konfirmasi HRD</p>
          </div>
          <div class="filter-bar">
            <input type="date" id="hrd-mon-tgl" class="form-control" value="${Formatters.escapeHtml(this.#filters.tanggal)}" />
            <select id="hrd-mon-div" class="form-control">
              <option value="semua">Semua Divisi</option>
              ${this.#divisions
                .map(
                  (d) => `<option value="${d.id}" ${this.#filters.divisionId === d.id ? 'selected' : ''}>${Formatters.escapeHtml(d.kode)} — ${Formatters.escapeHtml(d.nama)}</option>`
                )
                .join('')}
            </select>
            <select id="hrd-mon-status" class="form-control">
              <option value="semua" ${this.#filters.status === 'semua' ? 'selected' : ''}>Semua Status</option>
              <option value="tepat_waktu" ${this.#filters.status === 'tepat_waktu' ? 'selected' : ''}>Tepat Waktu</option>
              <option value="terlambat" ${this.#filters.status === 'terlambat' ? 'selected' : ''}>Terlambat</option>
              <option value="dinas_luar" ${this.#filters.status === 'dinas_luar' ? 'selected' : ''}>Dinas Luar</option>
            </select>
            <button type="button" class="btn-secondary btn-sm" id="hrd-mon-reset">Reset</button>
          </div>
        </div>

        ${
          logs.length
            ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Karyawan</th>
                  <th>Divisi</th>
                  <th>Tanggal</th>
                  <th>Clock-In / Out</th>
                  <th>Jarak GPS</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${logs
                  .map(
                    (l, idx) => `
                  <tr>
                    <td>
                      <strong>${Formatters.escapeHtml(l.employee?.nama || '-')}</strong><br/>
                      <span style="font-size:11px;color:var(--text-muted);">${Formatters.escapeHtml(l.employee?.nip || '')} • ${Formatters.escapeHtml(l.kode_sesi || '')}</span>
                    </td>
                    <td>${Formatters.escapeHtml(l.employee?.division?.kode || '-')}</td>
                    <td>${Formatters.formatDate(l.tanggal)}</td>
                    <td>${Formatters.formatTime(l.clock_in)}<br/><span style="font-size:11px;color:var(--text-secondary);">${Formatters.formatTime(l.clock_out)}</span></td>
                    <td>${l.jarak_meter ?? 0} m</td>
                    <td>${Formatters.statusBadge(l.status)}</td>
                    <td>
                      <button type="button" class="btn-secondary btn-sm btn-verify-log" data-index="${idx}">
                        Verifikasi (03B)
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
            : '<div class="empty-state">Belum ada log presensi sesuai filter.</div>'
        }
      </section>
    `;
  }

  bindEvents() {
    this.container.querySelectorAll('.hr-policy-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const nextPolicy = btn.dataset.policy;
        try {
          await this.#api.put('/configs', { kebijakanGeofence: nextPolicy });
          const label =
            nextPolicy === 'darurat_wfh'
              ? 'WFH'
              : nextPolicy === 'hybrid_dinas_luar'
                ? 'Hybrid'
                : 'WFO Ketat';
          Toast.success(`Kebijakan sistem diubah ke ${label}. Panel karyawan otomatis tersinkronisasi!`);
          await this.loadAndMount();
        } catch (err) {
          Toast.error(err.message);
        }
      });
    });

    this.container.querySelectorAll('.btn-hyb-approve').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await this.#api.patch(`/leaves/${btn.dataset.id}/approve`, {
            disetujui: true,
            catatan: 'Mode Hybrid dikonfirmasi HRD'
          });
          Toast.success('Izin Mode Hybrid dikonfirmasi! Karyawan kini dapat presensi GPS dari luar kantor.');
          await this.loadAndMount();
        } catch (err) {
          Toast.error(err.message);
        }
      });
    });

    this.container.querySelectorAll('.btn-hyb-reject').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await this.#api.patch(`/leaves/${btn.dataset.id}/approve`, {
            disetujui: false,
            catatan: 'Izin Mode Hybrid ditolak HRD'
          });
          Toast.warning('Izin Mode Hybrid ditolak.');
          await this.loadAndMount();
        } catch (err) {
          Toast.error(err.message);
        }
      });
    });

    this.container.querySelector('#hrd-mon-tgl')?.addEventListener('change', (e) => {
      this.#filters.tanggal = e.target.value;
      this.loadAndMount();
    });
    this.container.querySelector('#hrd-mon-div')?.addEventListener('change', (e) => {
      this.#filters.divisionId = e.target.value;
      this.loadAndMount();
    });
    this.container.querySelector('#hrd-mon-status')?.addEventListener('change', (e) => {
      this.#filters.status = e.target.value;
      this.loadAndMount();
    });
    this.container.querySelector('#hrd-mon-reset')?.addEventListener('click', () => {
      this.#filters = { tanggal: '', status: 'semua', divisionId: 'semua' };
      this.loadAndMount();
    });

    this.container.querySelectorAll('.btn-verify-log').forEach((btn) => {
      btn.addEventListener('click', () => {
        const log = this.#data.logs[Number(btn.dataset.index)];
        if (log) this.#openVerifyModal(log);
      });
    });
  }

  #openVerifyModal(log) {
    this.#modal.open({
      title: `Verifikasi Presensi (Layar 03B) — ${log.kode_sesi || ''}`,
      bodyHtml: `
        <div class="form-grid">
          <div class="card-elevated">
            <div><strong>Karyawan:</strong> ${Formatters.escapeHtml(log.employee?.nama || '-')} (${Formatters.escapeHtml(log.employee?.nip || '-')})</div>
            <div><strong>Tanggal & Jam:</strong> ${Formatters.formatDate(log.tanggal)} • Masuk ${Formatters.formatTime(log.clock_in)}</div>
            <div><strong>Lokasi Label:</strong> ${Formatters.escapeHtml(log.lokasi_label || '-')}</div>
            <div><strong>Koordinat GPS:</strong> ${log.lat ?? '-'}, ${log.lng ?? '-'} (${log.jarak_meter ?? 0} m dari kantor)</div>
            <div><strong>Catatan Karyawan:</strong> ${Formatters.escapeHtml(log.catatan_karyawan || '-')}</div>
          </div>

          <form id="verify-form" class="form-grid">
            <div class="form-group">
              <label class="form-label" for="ver-keputusan">Keputusan Verifikasi HRD</label>
              <select id="ver-keputusan" class="form-control">
                <option value="tepat_waktu" ${log.status === 'tepat_waktu' ? 'selected' : ''}>Tepat Waktu</option>
                <option value="terlambat" ${log.status === 'terlambat' ? 'selected' : ''}>Terlambat</option>
                <option value="dinas_luar" ${log.status === 'dinas_luar' ? 'selected' : ''}>Dinas Luar (Disahkan)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="ver-catatan">Catatan HRD</label>
              <textarea id="ver-catatan" class="form-control" rows="2" placeholder="Mis. Dikonfirmasi sesuai surat tugas...">${Formatters.escapeHtml(log.catatan_hrd || '')}</textarea>
            </div>
            <button type="submit" class="btn-lime">Simpan Verifikasi</button>
          </form>
        </div>
      `,
      onMounted: (bodyEl, modal) => {
        bodyEl.querySelector('#verify-form')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            await this.#api.patch(`/attendances/${log.id}/verify`, {
              keputusan: bodyEl.querySelector('#ver-keputusan').value,
              catatan: bodyEl.querySelector('#ver-catatan').value
            });
            Toast.success('Verifikasi presensi HRD tersimpan.');
            modal.close();
            await this.loadAndMount();
          } catch (err) {
            Toast.error(err.message);
          }
        });
      }
    });
  }
}
