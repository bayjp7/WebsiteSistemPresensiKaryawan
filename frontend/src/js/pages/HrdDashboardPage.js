import { BaseComponent } from '../components/BaseComponent.js';
import { DatePickerHelper } from '../components/DatePickerHelper.js';
import { GeofenceMapComponent } from '../components/GeofenceMapComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 03 (Panel Monitoring Presensi HRD + Kontrol 3 Mode WFO/Hybrid/WFH + Konfirmasi Hybrid)
 * & Layar 03B (Modal Detail Validasi Geofence GPS & Presensi) — Figma 1:1.
 */
export class HrdDashboardPage extends BaseComponent {
  #api;
  #modal;
  #navigate;
  #data = { kpi: {}, config: null, logs: [], pendingHybridRequests: [] };
  #divisions = [];
  #filters = { tanggal: '', status: 'semua', divisionId: 'semua', search: '' };
  #visualMode = 'map'; // 'map' | 'radar'
  #mapComponent = null;

  constructor(selector, { api, modal, navigate }) {
    super(selector);
    this.#api = api;
    this.#modal = modal;
    this.#navigate = navigate;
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

  #getFilteredLogs() {
    const q = this.#filters.search.trim().toLowerCase();
    const logs = this.#data.logs || [];
    if (!q) return logs;
    return logs.filter(
      (l) =>
        (l.employee?.nama || '').toLowerCase().includes(q) ||
        (l.employee?.nip || '').toLowerCase().includes(q) ||
        (l.lokasi_label || '').toLowerCase().includes(q)
    );
  }

  render() {
    const { kpi, config, pendingHybridRequests = [] } = this.#data;
    const logs = this.#getFilteredLogs();
    const activePolicy = kpi.kebijakanAktif || 'wfo_ketat';
    const totalAktif = kpi.totalKaryawanAktif ?? 0;
    const hadirCount = (kpi.tepatWaktu ?? 0) + (kpi.terlambat ?? 0) + (kpi.dinasLuar ?? 0);
    const hadirPct = totalAktif ? ((hadirCount / totalAktif) * 100).toFixed(1) : '0.0';
    const radiusMeter = Number(config?.radius_meter ?? 15);
    const lokasiKantor = config?.nama_lokasi || 'Fakultas Ilmu Komputer UPNVJ';

    return `
      <!-- 4 KPI CARDS (FIGMA 03) -->
      <div class="grid-4" style="margin-bottom:18px;">
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">HADIR HARI INI</span>
            <span class="badge badge-lime" style="font-size:10px;padding:2px 8px;">${hadirPct}% Terdata</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${hadirCount} / ${totalAktif}</span>
            <span class="kpi-unit">Orang</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">TEPAT WAKTU</span>
            <span class="badge badge-lime" style="font-size:10px;padding:2px 8px;">Masuk &lt; ${(config?.batas_tepat_waktu || '08:15').slice(0, 5)}</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${kpi.tepatWaktu ?? 0}</span>
            <span class="kpi-unit">Orang</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">TERLAMBAT</span>
            <span class="badge badge-amber" style="font-size:10px;padding:2px 8px;">Perlu Konfirmasi</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${kpi.terlambat ?? 0}</span>
            <span class="kpi-unit">Orang</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">PENGAJUAN IZIN / CUTI</span>
            <span class="badge badge-purple" style="font-size:10px;padding:2px 8px;">${kpi.hybridMenunggu ?? 0} Hybrid</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${kpi.pengajuanMenunggu ?? 0}</span>
            <span class="kpi-unit">Orang</span>
          </div>
        </div>
      </div>

      <!-- KONTROL 3 MODE PRESENSI KARYAWAN (TERINTEGRASI REAL-TIME — DIPERTAHANKAN) -->
      <section class="card" style="margin-bottom:18px;padding:16px 18px;">
        <div class="card-header" style="margin-bottom:12px;">
          <div>
            <h2 class="card-title" style="font-size:13px;text-transform:uppercase;letter-spacing:0.03em;">KONTROL MODE PRESENSI KARYAWAN (TERINTEGRASI REAL-TIME)</h2>
            <p class="card-subtitle">Perubahan mode di sini otomatis mengubah panel Presensi GPS seluruh karyawan</p>
          </div>
          ${Formatters.statusBadge(activePolicy)}
        </div>
        <div class="grid-3" style="gap:10px;">
          <button type="button" class="portal-option hr-policy-btn ${activePolicy === 'wfo_ketat' ? 'active' : ''}" data-policy="wfo_ketat">
            <div class="portal-option-title"><span class="portal-radio-dot"></span><span>WFO Ketat</span></div>
            <div class="portal-option-sub">Karyawan wajib presensi GPS di dalam radius kantor</div>
          </button>
          <button type="button" class="portal-option hr-policy-btn ${activePolicy === 'hybrid_dinas_luar' ? 'active' : ''}" data-policy="hybrid_dinas_luar">
            <div class="portal-option-title"><span class="portal-radio-dot"></span><span>Hybrid (Konfirmasi HRD)</span></div>
            <div class="portal-option-sub">Di Kantor, Dinas Luar, atau Di Rumah (luar kantor wajib konfirmasi HRD)</div>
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
        <section class="card" style="margin-bottom:18px;border-color:rgba(245,158,11,0.45);">
          <div class="card-header">
            <div>
              <h2 class="card-title" style="color:var(--status-warning-amber);font-size:13.5px;text-transform:uppercase;">KONFIRMASI IZIN MODE HYBRID MENUNGGU (${pendingHybridRequests.length})</h2>
              <p class="card-subtitle">Karyawan belum bisa presensi GPS dari luar kantor sebelum Anda mengonfirmasi permintaan ini</p>
            </div>
          </div>
          <div class="figma-table-wrap">
            <table class="figma-table">
              <thead>
                <tr>
                  <th>KARYAWAN</th>
                  <th>TANGGAL</th>
                  <th>TIPE HYBRID</th>
                  <th>ALASAN / LOKASI TUGAS</th>
                  <th>KONFIRMASI HRD</th>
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
                        <button type="button" class="btn-lime btn-sm btn-hyb-approve" data-id="${h.id}">✓ Konfirmasi</button>
                        <button type="button" class="btn-danger btn-sm btn-hyb-reject" data-id="${h.id}">× Tolak</button>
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

      <!-- LAYOUT 2 KOLOM FIGMA 03: KEHADIRAN PER DIVISI & RADAR (KIRI) + STREAM LOG (KANAN) -->
      <div class="figma-dash-grid">
        <div class="figma-stack">
          <section class="card" style="padding:18px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
              <span class="kpi-label">KEHADIRAN PER DIVISI</span>
              <span style="font-size:11.5px;color:var(--text-muted);">Total ${this.#divisions.length} Divisi</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:12px;">
              ${this.#divisions
                .map((d) => {
                  const pct = Math.min(100, Number(d.persentaseTerisi ?? 80));
                  const isAmber = pct < 82;
                  return `
                    <div>
                      <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px;">
                        <span style="font-weight:500;">${Formatters.escapeHtml(d.nama)}</span>
                        <span style="font-weight:700;color:${isAmber ? 'var(--status-warning-amber)' : 'var(--brand-primary-lime)'};">
                          ${d.jumlahAnggota ?? 0} / ${d.kapasitas_kursi ?? 10} (${pct}%)
                        </span>
                      </div>
                      <div class="inline-progress-track">
                        <div class="inline-progress-fill ${isAmber ? 'amber' : ''}" style="width:${pct}%;"></div>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </section>

          <section class="card" style="padding:18px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
              <span class="kpi-label">PEMANTAUAN RADIUS GEOFENCE KANTOR</span>
              <div style="display:flex;align-items:center;gap:6px;">
                <div class="map-view-toggle">
                  <button type="button" class="map-toggle-btn ${this.#visualMode === 'map' ? 'active' : ''}" id="hrd-mode-map">Peta</button>
                  <button type="button" class="map-toggle-btn ${this.#visualMode === 'radar' ? 'active' : ''}" id="hrd-mode-radar">Radar</button>
                </div>
                <span style="font-size:11px;font-weight:700;color:var(--brand-primary-lime);">${radiusMeter}m</span>
              </div>
            </div>

            <div class="card-elevated" style="background:#0D1016;padding:10px 12px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div>
                <div style="font-size:12px;font-weight:700;">${Formatters.escapeHtml(lokasiKantor)}</div>
                <div style="font-size:11px;color:var(--text-secondary);margin-top:2px;">
                  ${kpi.tepatWaktu ?? 0} WFO Valid • ${kpi.terlambat ?? 0} Terlambat • ${kpi.dinasLuar ?? 0} Dinas Luar
                </div>
              </div>
              ${
                this.#visualMode === 'map'
                  ? '<button type="button" class="btn-secondary btn-sm" id="btn-hrd-focus-office" style="padding:4px 8px;font-size:10.5px;">Fokus HQ</button>'
                  : ''
              }
            </div>

            ${
              this.#visualMode === 'map'
                ? `
              <div id="hrd-geofence-map-slot"></div>
              <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-secondary);padding:6px 10px;background:#10141C;border:1px solid #1C222C;border-radius:8px;margin-top:8px;">
                <span><span style="color:var(--brand-primary-lime);">●</span> ${kpi.tepatWaktu ?? 0} WFO Normal</span>
                <span><span style="color:var(--status-warning-amber);">●</span> ${kpi.terlambat ?? 0} Terlambat</span>
                <span><span style="color:var(--status-info-sky);">●</span> ${kpi.dinasLuar ?? 0} Dinas Luar</span>
              </div>
            `
                : `
              <div class="radar-canvas-box">
                <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
                  <span class="badge badge-muted" style="font-size:9.5px;background:#12161E;">LIVE RADAR • ${this.#divisions.length} DIVISI</span>
                  <span class="badge badge-amber" style="font-size:9.5px;">${kpi.dinasLuar ?? 0} Luar Radius</span>
                </div>
                <svg viewBox="0 0 320 176" width="100%" height="162" style="display:block;">
                  <circle cx="160" cy="88" r="60" fill="rgba(195,245,60,0.06)" stroke="rgba(195,245,60,0.45)" stroke-width="1.2" stroke-dasharray="4 4"/>
                  <circle cx="160" cy="88" r="36" fill="none" stroke="rgba(195,245,60,0.28)" stroke-width="1" stroke-dasharray="3 3"/>
                  <text x="160" y="22" fill="#C3F53C" font-size="9" font-weight="600" text-anchor="middle">${radiusMeter}m Radius</text>
                  <circle cx="152" cy="84" r="3.5" fill="#C3F53C"/>
                  <circle cx="168" cy="78" r="3.5" fill="#C3F53C"/>
                  <circle cx="160" cy="96" r="3.5" fill="#C3F53C"/>
                  <circle cx="144" cy="95" r="3.5" fill="#C3F53C"/>
                  <circle cx="174" cy="92" r="3.5" fill="#C3F53C"/>
                  <circle cx="114" cy="122" r="4.5" fill="#F59E0B"/>
                  <line x1="160" y1="88" x2="242" y2="42" stroke="#F59E0B" stroke-width="1.2" stroke-dasharray="3 3"/>
                  <circle cx="242" cy="42" r="4.5" fill="#38BDF8"/>
                  <rect x="176" y="102" width="76" height="18" rx="4" fill="#121720" stroke="rgba(195,245,60,0.4)"/>
                  <text x="214" y="114" fill="#C3F53C" font-size="8.5" font-weight="600" text-anchor="middle">${kpi.tepatWaktu ?? 0} WFO Valid</text>
                </svg>
                <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-secondary);padding:6px 8px;background:#10141C;border-radius:8px;margin-top:4px;">
                  <span><span style="color:var(--brand-primary-lime);">●</span> ${kpi.tepatWaktu ?? 0} WFO Normal</span>
                  <span><span style="color:var(--status-warning-amber);">●</span> ${kpi.terlambat ?? 0} Terlambat</span>
                  <span><span style="color:var(--status-info-sky);">●</span> ${kpi.dinasLuar ?? 0} Dinas Luar</span>
                </div>
              </div>
            `
            }
          </section>
        </div>

        <!-- STREAM LOG KEHADIRAN REAL-TIME -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title" style="font-size:13.5px;text-transform:uppercase;letter-spacing:0.02em;">STREAM LOG KEHADIRAN REAL-TIME HARI INI</h2>
              <p class="card-subtitle">Aktivitas presensi masuk dan verifikasi GPS terkini dari ${totalAktif} karyawan.</p>
            </div>
            <div class="filter-bar">
              <input id="hrd-mon-search" class="form-control" style="min-width:155px;padding:7px 11px;font-size:12px;" placeholder="🔍 Filter presensi..." value="${Formatters.escapeHtml(this.#filters.search)}" />
              ${DatePickerHelper.renderDateSelect({ id: 'hrd-mon-tgl', value: this.#filters.tanggal, allowEmpty: true, compact: true })}
              <select id="hrd-mon-div" class="form-control" style="min-width:120px;padding:7px 10px;font-size:12px;">
                <option value="semua">Semua Divisi</option>
                ${this.#divisions
                  .map(
                    (d) => `<option value="${d.id}" ${this.#filters.divisionId === d.id ? 'selected' : ''}>${Formatters.escapeHtml(d.kode)}</option>`
                  )
                  .join('')}
              </select>
              <select id="hrd-mon-status" class="form-control" style="min-width:120px;padding:7px 10px;font-size:12px;">
                <option value="semua" ${this.#filters.status === 'semua' ? 'selected' : ''}>Semua Status</option>
                <option value="tepat_waktu" ${this.#filters.status === 'tepat_waktu' ? 'selected' : ''}>Tepat Waktu</option>
                <option value="terlambat" ${this.#filters.status === 'terlambat' ? 'selected' : ''}>Terlambat</option>
                <option value="dinas_luar" ${this.#filters.status === 'dinas_luar' ? 'selected' : ''}>Dinas Luar</option>
              </select>
            </div>
          </div>

          ${
            logs.length
              ? `
            <div class="figma-table-wrap">
              <table class="figma-table">
                <thead>
                  <tr>
                    <th>WAKTU</th>
                    <th>KARYAWAN & NIP</th>
                    <th>DIVISI</th>
                    <th>VALIDASI GPS</th>
                    <th>STATUS</th>
                    <th>AKSI HRD</th>
                  </tr>
                </thead>
                <tbody>
                  ${logs
                    .map(
                      (l, idx) => `
                    <tr>
                      <td>
                        <strong style="color:var(--brand-primary-lime);">${Formatters.formatTime(l.clock_in)}</strong><br/>
                        <span style="font-size:10.5px;color:var(--text-muted);">${Formatters.formatDate(l.tanggal)}</span>
                      </td>
                      <td>
                        <strong>${Formatters.escapeHtml(l.employee?.nama || '-')}</strong><br/>
                        <span style="font-size:11px;color:var(--text-muted);">NIP: ${Formatters.escapeHtml(l.employee?.nip || '-')}</span>
                      </td>
                      <td style="color:var(--text-secondary);">${Formatters.escapeHtml(l.employee?.division?.kode?.replace('DIV-', '') || '-')}</td>
                      <td style="color:var(--text-secondary);">${Formatters.escapeHtml(l.lokasi_label || 'FIK UPNVJ')} (${l.jarak_meter ?? 0}m)</td>
                      <td>${Formatters.statusBadge(l.status)}</td>
                      <td>
                        <button type="button" class="btn-secondary btn-sm btn-verify-log" data-index="${idx}">
                          ${l.status === 'terlambat' ? 'Konfirmasi' : 'Detail GPS'}
                        </button>
                      </td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:11.5px;color:var(--text-muted);">
              <span>Menampilkan ${logs.length} entri presensi terbaru • Auto-sync Supabase</span>
              <button type="button" class="forgot-link" id="btn-go-reports-footer">Lihat Rekap Lengkap ›</button>
            </div>
          `
              : '<div class="empty-state">Belum ada log presensi sesuai filter.</div>'
          }
        </section>
      </div>
    `;
  }

  bindEvents() {
    const totalAktif = this.#data.kpi?.totalKaryawanAktif ?? 0;
    const statusPill = document.querySelector('#topbar-status-pill');
    const statusText = document.querySelector('#topbar-status-text');
    if (statusPill && statusText) {
      statusPill.className = 'status-live-pill';
      statusText.textContent = `Live Server: ${totalAktif} SDM Terhubung`;
    }
    const actionsEl = document.querySelector('#topbar-page-actions');
    if (actionsEl) {
      actionsEl.innerHTML = `
        <button type="button" class="btn-secondary btn-sm" id="btn-hrd-sync">↻ Sinkronkan Data</button>
        <button type="button" class="btn-lime btn-sm" id="btn-hrd-recap">📊 Rekap Hari Ini</button>
      `;
      actionsEl.querySelector('#btn-hrd-sync')?.addEventListener('click', async () => {
        await this.loadAndMount();
        Toast.success('Data monitoring presensi HRD tersinkronisasi.');
      });
      actionsEl.querySelector('#btn-hrd-recap')?.addEventListener('click', () => {
        this.#navigate?.('/hrd/reports');
      });
    }

    this.container.querySelector('#btn-go-reports-footer')?.addEventListener('click', () => {
      this.#navigate?.('/hrd/reports');
    });

    this.#mapComponent?.destroy();
    this.#mapComponent = null;
    if (this.#visualMode === 'map') {
      const slot = this.container.querySelector('#hrd-geofence-map-slot');
      if (slot) {
        const cfg = this.#data.config || {};
        const points = (this.#data.logs || [])
          .filter((l) => l.lat !== null && l.lng !== null && l.lat !== undefined && l.lng !== undefined)
          .map((l) => ({
            nama: l.employee?.nama || '-',
            nip: l.employee?.nip || '-',
            divisi: l.employee?.division?.kode?.replace('DIV-', '') || '-',
            lat: l.lat,
            lng: l.lng,
            jarak: l.jarak_meter ?? 0,
            status: l.status,
            clockIn: l.clock_in
          }));

        this.#mapComponent = new GeofenceMapComponent(slot, {
          officeLat: cfg.kantor_lat ?? -6.316082,
          officeLng: cfg.kantor_lng ?? 106.7949605,
          officeName: cfg.nama_lokasi || 'Fakultas Ilmu Komputer UPNVJ',
          radiusMeter: Number(cfg.radius_meter ?? 15),
          employeePoints: points,
          height: '230px'
        });
        this.#mapComponent.mount();
      }
    }

    this.container.querySelector('#hrd-mode-map')?.addEventListener('click', () => {
      if (this.#visualMode !== 'map') {
        this.#visualMode = 'map';
        this.mount();
      }
    });
    this.container.querySelector('#hrd-mode-radar')?.addEventListener('click', () => {
      if (this.#visualMode !== 'radar') {
        this.#visualMode = 'radar';
        this.mount();
      }
    });
    this.container.querySelector('#btn-hrd-focus-office')?.addEventListener('click', () => {
      this.#mapComponent?.focusOffice();
    });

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

    this.container.querySelector('#hrd-mon-search')?.addEventListener('input', (e) => {
      this.#filters.search = e.target.value;
      this.mount();
      const input = this.container.querySelector('#hrd-mon-search');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    });
    DatePickerHelper.bindDateSelect(this.container, 'hrd-mon-tgl', (val) => {
      this.#filters.tanggal = val;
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

    const filteredLogs = this.#getFilteredLogs();
    this.container.querySelectorAll('.btn-verify-log').forEach((btn) => {
      btn.addEventListener('click', () => {
        const log = filteredLogs[Number(btn.dataset.index)];
        if (log) this.#openVerifyModal(log);
      });
    });
  }

  #openVerifyModal(log) {
    let selectedDecision = log.status || 'tepat_waktu';
    const radiusMeter = Number(this.#data.config?.radius_meter ?? 15);

    this.#modal.open({
      title: 'Detail Validasi Geofence GPS & Presensi',
      subtitle: 'Verifikasi koordinat GPS, integritas lokasi, dan konfirmasi kehadiran.',
      bodyHtml: `
        <form id="verify-form" class="form-grid" style="gap:14px;">
          <div class="grid-2" style="gap:12px;">
            <div class="form-group">
              <label class="form-label">Karyawan & NIP</label>
              <div class="form-control">${Formatters.escapeHtml(log.employee?.nama || '-')} (${Formatters.escapeHtml(log.employee?.nip || '-')})</div>
            </div>
            <div class="form-group">
              <label class="form-label">Divisi & Shift Kerja</label>
              <div class="form-control">${Formatters.escapeHtml(log.employee?.division?.nama || '-')} (08:00 - 17:00)</div>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Titik Koordinat Presensi & Jarak Geofence</label>
            <div class="form-control">${Formatters.escapeHtml(log.lokasi_label || 'FIK UPNVJ')} (${log.lat ?? '-'}, ${log.lng ?? '-'}) • Jarak: ${log.jarak_meter ?? 0}m (Batas ${radiusMeter}m)</div>
          </div>

          <div class="grid-2" style="gap:12px;">
            <div class="form-group">
              <label class="form-label">Status Waktu Clock-In</label>
              <div class="form-control">${Formatters.formatTime(log.clock_in)} ${log.keterlambatan_menit ? `(Terlambat ${log.keterlambatan_menit} Menit)` : '(Tepat Waktu)'}</div>
            </div>
            <div class="form-group">
              <label class="form-label">Kode Sesi & Tanggal</label>
              <div class="form-control">${Formatters.escapeHtml(log.kode_sesi || '-')} • ${Formatters.formatDate(log.tanggal)}</div>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="ver-catatan">Catatan Keterangan Karyawan / Verifikasi HRD</label>
            <input id="ver-catatan" class="form-control" value="${Formatters.escapeHtml(log.catatan_hrd || log.catatan_karyawan || '')}" placeholder="Catatan konfirmasi HRD..." />
          </div>

          <div class="form-group">
            <label class="form-label">Keputusan Verifikasi Admin HRD</label>
            <input type="hidden" id="ver-keputusan" value="${selectedDecision}" />
            <div class="grid-3" style="gap:8px;">
              <button type="button" class="portal-option ver-opt-btn ${selectedDecision === 'tepat_waktu' ? 'active' : ''}" data-val="tepat_waktu" style="padding:10px 11px;">
                <div class="portal-option-title" style="font-size:12px;"><span class="portal-radio-dot"></span><span>Setujui (Tepat Waktu)</span></div>
                <div class="portal-option-sub" style="font-size:10.5px;">Hapus penalti keterlambatan</div>
              </button>
              <button type="button" class="portal-option ver-opt-btn ${selectedDecision === 'terlambat' ? 'active' : ''}" data-val="terlambat" style="padding:10px 11px;">
                <div class="portal-option-title" style="font-size:12px;"><span class="portal-radio-dot"></span><span>Tetap Terlambat</span></div>
                <div class="portal-option-sub" style="font-size:10.5px;">Sesuai aturan toleransi</div>
              </button>
              <button type="button" class="portal-option ver-opt-btn ${selectedDecision === 'dinas_luar' ? 'active' : ''}" data-val="dinas_luar" style="padding:10px 11px;">
                <div class="portal-option-title" style="font-size:12px;"><span class="portal-radio-dot"></span><span>Dinas Luar</span></div>
                <div class="portal-option-sub" style="font-size:10.5px;">Sahkan tugas luar kantor</div>
              </button>
            </div>
          </div>

          <div class="modal-footer-center">
            <button type="button" class="btn-secondary" id="ver-close-btn">× Tutup</button>
            <button type="submit" class="btn-lime">✓ Simpan Verifikasi GPS</button>
          </div>
        </form>
      `,
      onMounted: (bodyEl, modal) => {
        bodyEl.querySelector('#ver-close-btn')?.addEventListener('click', () => modal.close());
        bodyEl.querySelectorAll('.ver-opt-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedDecision = btn.dataset.val;
            bodyEl.querySelector('#ver-keputusan').value = selectedDecision;
            bodyEl.querySelectorAll('.ver-opt-btn').forEach((b) => b.classList.toggle('active', b === btn));
          });
        });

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
