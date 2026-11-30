import { BaseComponent } from '../components/BaseComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 02 - Dashboard & Presensi Mandiri Karyawan.
 * 3 Mode sinkron otomatis dari Panel HRD: WFO, Hybrid, WFH.
 * Sumber koordinat murni dari GPS perangkat saat ini berada.
 */
export class EmployeeDashboardPage extends BaseComponent {
  #api;
  #user;
  #focusHandler = null;
  #state = {
    activeMode: 'wfo', // 'wfo' | 'hybrid' | 'wfh' (otomatis dari HRD)
    selectedHybridChoice: 'HYBRID_KANTOR', // 'HYBRID_KANTOR' | 'HYBRID_DINAS' | 'HYBRID_WFH'
    config: null,
    hybridPermission: null,
    today: null,
    recent: [],
    gps: {
      status: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
      lat: null,
      lng: null,
      akurasi: null,
      errorMsg: '',
      updatedAt: null
    }
  };

  constructor(selector, { api, user }) {
    super(selector);
    this.#api = api;
    this.#user = user;
  }

  async loadAndMount({ fetchGps = true } = {}) {
    try {
      const res = await this.#api.get('/attendances/today');
      this.#state.activeMode = res.data.activeMode || 'wfo';
      this.#state.config = res.data.config;
      this.#state.hybridPermission = res.data.hybridPermission || null;
      this.#state.today = res.data.today;
      this.#state.recent = res.data.recent || [];
    } catch (err) {
      Toast.error(err.message);
    }

    this.mount();

    if (fetchGps && this.#state.gps.status === 'idle') {
      this.#detectDeviceGps();
    }

    if (!this.#focusHandler) {
      this.#focusHandler = () => {
        if (window.location.hash === '#/dashboard' || window.location.hash === '') {
          this.loadAndMount({ fetchGps: false });
        }
      };
      window.addEventListener('focus', this.#focusHandler);
    }
  }

  #detectDeviceGps() {
    if (!navigator.geolocation) {
      this.#state.gps = {
        status: 'error',
        lat: null,
        lng: null,
        akurasi: null,
        errorMsg: 'Browser/perangkat ini tidak mendukung Geolocation GPS.',
        updatedAt: null
      };
      this.mount();
      return;
    }

    this.#state.gps.status = 'loading';
    this.#state.gps.errorMsg = '';
    this.mount();

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.#state.gps = {
          status: 'ready',
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          akurasi: Math.round(pos.coords.accuracy || 0),
          errorMsg: '',
          updatedAt: new Date().toLocaleTimeString('id-ID', {
            timeZone: 'Asia/Jakarta',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
          })
        };
        this.mount();
      },
      (err) => {
        const msgMap = {
          1: 'Izin lokasi ditolak. Aktifkan izin Location/GPS pada browser Anda lalu klik Deteksi Ulang.',
          2: 'Sinyal GPS perangkat tidak tersedia saat ini.',
          3: 'Waktu deteksi GPS perangkat habis. Coba klik Deteksi Ulang.'
        };
        this.#state.gps = {
          status: 'error',
          lat: null,
          lng: null,
          akurasi: null,
          errorMsg: msgMap[err.code] || err.message,
          updatedAt: null
        };
        this.mount();
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  #getGeofenceEvaluation() {
    const cfg = this.#state.config || { kantor_lat: -6.316082, kantor_lng: 106.7949605, radius_meter: 15 };
    const { gps, activeMode, hybridPermission } = this.#state;
    const batas = Number(cfg.radius_meter || 15);

    if (gps.status !== 'ready' || gps.lat === null || gps.lng === null) {
      return { jarak: null, batas, dalamRadius: false, canSubmit: false, reason: 'Menunggu koordinat GPS perangkat...' };
    }

    const jarak = Formatters.haversineMeters(
      gps.lat,
      gps.lng,
      Number(cfg.kantor_lat),
      Number(cfg.kantor_lng)
    );
    const dalamRadius = jarak <= batas;

    if (activeMode === 'wfh') {
      return {
        jarak,
        batas,
        dalamRadius,
        canSubmit: true,
        reason: 'Mode WFH aktif dari HRD — presensi GPS perangkat dari lokasi Anda saat ini diizinkan.'
      };
    }

    if (activeMode === 'hybrid') {
      if (dalamRadius) {
        return {
          jarak,
          batas,
          dalamRadius: true,
          canSubmit: true,
          reason: 'Mode Hybrid aktif — Anda berada di dalam radius kantor, presensi langsung diizinkan.'
        };
      }
      const hybridApproved = hybridPermission?.status === 'disetujui';
      if (hybridApproved) {
        return {
          jarak,
          batas,
          dalamRadius: false,
          canSubmit: true,
          reason: 'Izin Mode Hybrid Anda sudah dikonfirmasi HRD — presensi GPS di luar kantor diizinkan.'
        };
      }
      const pendingText =
        hybridPermission?.status === 'menunggu'
          ? 'Pengajuan izin Hybrid Anda masih menunggu konfirmasi HRD. Presensi di luar kantor belum dapat diterima.'
          : hybridPermission?.status === 'ditolak'
            ? 'Pengajuan izin Hybrid hari ini ditolak HRD. Presensi di luar kantor tidak dapat diterima.'
            : 'Anda di luar radius kantor pada mode Hybrid. Ajukan izin Dinas Luar / WFH dan tunggu konfirmasi HRD terlebih dahulu.';
      return { jarak, batas, dalamRadius: false, canSubmit: false, reason: pendingText };
    }

    // Mode WFO Ketat
    return {
      jarak,
      batas,
      dalamRadius,
      canSubmit: dalamRadius,
      reason: dalamRadius
        ? 'Mode WFO Ketat — GPS perangkat berada di dalam radius kantor.'
        : `Mode WFO Ketat — lokasi perangkat Anda (${jarak.toFixed(1)}m) berada di luar batas radius ${batas}m.`
    };
  }

  #renderHybridPanel() {
    if (this.#state.activeMode !== 'hybrid') return '';
    const perm = this.#state.hybridPermission;

    if (perm?.status === 'disetujui') {
      return `
        <div class="card-elevated" style="border-color:rgba(195,245,60,0.4);background:rgba(195,245,60,0.06);">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <strong style="color:var(--brand-primary-lime);font-size:13px;">Izin Mode Hybrid Hari Ini Dikonfirmasi HRD</strong>
            ${Formatters.statusBadge(perm.jam_aktual || 'HYBRID_DINAS')}
          </div>
          <p style="font-size:12px;color:var(--text-secondary);">
            ${Formatters.escapeHtml(perm.alasan)} — Catatan HRD: <em>${Formatters.escapeHtml(perm.catatan_approval || 'Disetujui')}</em>
          </p>
        </div>
      `;
    }

    if (perm?.status === 'menunggu') {
      return `
        <div class="card-elevated" style="border-color:rgba(245,158,11,0.4);background:rgba(245,158,11,0.08);">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <strong style="color:var(--status-warning-amber);font-size:13px;">Menunggu Konfirmasi HRD (Mode Hybrid)</strong>
            ${Formatters.statusBadge(perm.jam_aktual || 'HYBRID_DINAS')}
          </div>
          <p style="font-size:12px;color:var(--text-secondary);">
            Permohonan Anda (${Formatters.escapeHtml(perm.alasan)}) belum dikonfirmasi HRD. Presensi GPS di luar wilayah kantor belum dapat diterima sampai HRD menyetujui.
          </p>
        </div>
      `;
    }

    const choice = this.#state.selectedHybridChoice;
    const isKantor = choice === 'HYBRID_KANTOR';

    return `
      <div class="card-elevated" style="border-color:rgba(56,189,248,0.35);">
        <div style="margin-bottom:10px;">
          <strong style="font-size:13px;color:var(--status-info-sky);">Pilihan Lokasi Mode Hybrid (Di Kantor / Dinas Luar / Di Rumah)</strong>
          <p style="font-size:12px;color:var(--text-secondary);margin-top:2px;">
            ${
              perm?.status === 'ditolak'
                ? `Pengajuan luar kantor sebelumnya ditolak HRD (${Formatters.escapeHtml(perm.catatan_approval || '-')}). Pilih lokasi kerja hari ini:`
                : 'Pilih lokasi kerja Hybrid Anda: di kantor langsung bisa presensi dalam radius, sedangkan Dinas Luar / Di Rumah wajib dikonfirmasi HRD terlebih dahulu.'
            }
          </p>
        </div>

        <div class="grid-3" style="gap:8px;margin-bottom:12px;">
          <button type="button" class="portal-option hyb-choice-btn ${choice === 'HYBRID_KANTOR' ? 'active' : ''}" data-choice="HYBRID_KANTOR" style="padding:10px 12px;">
            <div class="portal-option-title"><span class="portal-radio-dot"></span><span>Di Kantor</span></div>
            <div class="portal-option-sub">WFO dalam radius kantor</div>
          </button>
          <button type="button" class="portal-option hyb-choice-btn ${choice === 'HYBRID_DINAS' ? 'active' : ''}" data-choice="HYBRID_DINAS" style="padding:10px 12px;">
            <div class="portal-option-title"><span class="portal-radio-dot"></span><span>Dinas Luar</span></div>
            <div class="portal-option-sub">Wajib konfirmasi HRD</div>
          </button>
          <button type="button" class="portal-option hyb-choice-btn ${choice === 'HYBRID_WFH' ? 'active' : ''}" data-choice="HYBRID_WFH" style="padding:10px 12px;">
            <div class="portal-option-title"><span class="portal-radio-dot"></span><span>Di Rumah</span></div>
            <div class="portal-option-sub">WFH wajib konfirmasi HRD</div>
          </button>
        </div>

        ${
          isKantor
            ? `
          <div style="font-size:12px;color:var(--brand-primary-lime);background:rgba(195,245,60,0.06);border:1px solid rgba(195,245,60,0.25);padding:10px 12px;border-radius:10px;">
            Mode <strong>Hybrid — Di Kantor</strong>: Anda dapat langsung menekan <strong>Clock-In</strong> menggunakan GPS perangkat saat berada di dalam radius kantor tanpa perlu menunggu konfirmasi HRD.
          </div>
        `
            : `
          <form id="hybrid-req-form" class="form-grid" style="gap:10px;">
            <input type="hidden" id="hyb-tipe" value="${Formatters.escapeHtml(choice)}" />
            <input id="hyb-alasan" class="form-control" placeholder="${choice === 'HYBRID_WFH' ? 'Alasan bekerja dari rumah hari ini...' : 'Lokasi & keperluan dinas luar hari ini...'}" required />
            <button type="submit" class="btn-secondary btn-sm" id="btn-submit-hybrid" style="justify-self:start;">
              Ajukan Konfirmasi ${choice === 'HYBRID_WFH' ? 'Di Rumah (WFH)' : 'Dinas Luar'} ke HRD
            </button>
          </form>
        `
        }
      </div>
    `;
  }

  render() {
    const { config, today, recent, activeMode, gps } = this.#state;
    const evalGeo = this.#getGeofenceEvaluation();
    const sisaCuti = Math.max(0, (this.#user?.kuotaCutiTahunan ?? 12) - (this.#user?.kuotaCutiTerpakai ?? 0));
    const sudahClockIn = Boolean(today?.clock_in);
    const sudahClockOut = Boolean(today?.clock_out);

    const modes = [
      { id: 'wfo', title: 'WFO', sub: 'WFO Ketat (Dalam Radius Kantor)' },
      { id: 'hybrid', title: 'Hybrid', sub: 'Di Kantor, Dinas Luar, atau Di Rumah' },
      { id: 'wfh', title: 'WFH', sub: 'Bebas Radius (Otomatis dari HRD)' }
    ];

    return `
      <div class="grid-4" style="margin-bottom:18px;">
        <div class="kpi-card">
          <span class="kpi-label">Status Hari Ini</span>
          <div>${today ? Formatters.statusBadge(today.status) : '<span class="badge badge-muted">Belum Clock-In</span>'}</div>
          <span class="kpi-meta">${today?.kode_sesi || 'Belum ada sesi hari ini'}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Jam Masuk / Pulang</span>
          <div class="kpi-value" style="font-size:18px;">
            ${Formatters.formatTime(today?.clock_in)} — ${Formatters.formatTime(today?.clock_out)}
          </div>
          <span class="kpi-meta">Batas tepat waktu: ${config?.batas_tepat_waktu?.slice(0, 5) || '08:15'} WIB</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Jarak GPS Perangkat</span>
          <div class="kpi-value" style="color:${evalGeo.canSubmit ? 'var(--brand-primary-lime)' : 'var(--status-danger-red)'};">
            ${evalGeo.jarak !== null ? `${evalGeo.jarak.toFixed(1)} m` : '—'}
          </div>
          <span class="kpi-meta">Radius kantor: ${evalGeo.batas} m • Mode: ${activeMode.toUpperCase()}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Sisa Kuota Cuti Tahunan</span>
          <div class="kpi-value">${sisaCuti} <span style="font-size:14px;color:var(--text-secondary);font-weight:500;">Hari</span></div>
          <span class="kpi-meta">Terpakai ${this.#user?.kuotaCutiTerpakai ?? 0} dari ${this.#user?.kuotaCutiTahunan ?? 12} hari</span>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:18px;">
        <section class="geofence-hero">
          <div class="card-header" style="margin-bottom:0;">
            <div>
              <h2 class="card-title">Presensi GPS Perangkat</h2>
              <p class="card-subtitle">${Formatters.escapeHtml(config?.nama_lokasi || 'Fakultas Ilmu Komputer UPNVJ')}</p>
            </div>
            <button type="button" class="btn-secondary btn-sm" id="btn-sync-hrd">Sinkronkan Mode HRD</button>
          </div>

          <div>
            <div style="font-size:12px;color:var(--text-secondary);margin-bottom:8px;">
              Mode Presensi Aktif (Otomatis Terintegrasi dari Pengaturan Panel HRD):
            </div>
            <div class="grid-3" style="gap:10px;">
              ${modes
                .map((m) => {
                  const isActive = activeMode === m.id;
                  return `
                  <div
                    class="portal-option ${isActive ? 'active' : ''}"
                    style="cursor:default;opacity:${isActive ? '1' : '0.52'};"
                  >
                    <div class="portal-option-title">
                      <span class="portal-radio-dot"></span>
                      <span>${m.title}</span>
                    </div>
                    <div class="portal-option-sub">${m.sub}</div>
                  </div>
                `;
                })
                .join('')}
            </div>
          </div>

          <div class="radar-status">
            <div class="radar-dot ${evalGeo.canSubmit ? '' : 'danger'}"></div>
            <div style="flex:1;">
              <div style="font-weight:600;font-size:13px;">
                ${
                  gps.status === 'loading'
                    ? 'Mendeteksi lokasi GPS perangkat Anda...'
                    : gps.status === 'error'
                      ? Formatters.escapeHtml(gps.errorMsg)
                      : Formatters.escapeHtml(evalGeo.reason)
                }
              </div>
              <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">
                ${
                  gps.status === 'ready'
                    ? `GPS Perangkat Sekarang • Lat ${gps.lat.toFixed(6)}, Lng ${gps.lng.toFixed(6)} (±${gps.akurasi}m) • Pukul ${gps.updatedAt} WIB`
                    : 'Sumber koordinat: GPS Perangkat Sekarang Berada'
                }
              </div>
            </div>
            <button type="button" class="btn-secondary btn-sm" id="btn-gps-real" ${gps.status === 'loading' ? 'disabled' : ''}>
              ${gps.status === 'loading' ? 'Mendeteksi...' : 'Deteksi Ulang GPS'}
            </button>
          </div>

          ${this.#renderHybridPanel()}

          <div class="form-group">
            <label class="form-label" for="presensi-catatan">Catatan Kehadiran (Opsional)</label>
            <input id="presensi-catatan" class="form-control" placeholder="Mis. Hadir di kantor / Dinas lapangan / WFH..." />
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="btn-lime" id="btn-clock-in" ${sudahClockIn || gps.status !== 'ready' ? 'disabled' : ''}>
              ${sudahClockIn ? 'Sudah Clock-In Hari Ini' : `Clock-In (${activeMode.toUpperCase()})`}
            </button>
            <button type="button" class="btn-secondary" id="btn-clock-out" ${!sudahClockIn || sudahClockOut || gps.status !== 'ready' ? 'disabled' : ''}>
              ${sudahClockOut ? 'Sudah Clock-Out' : 'Clock-Out Pulang'}
            </button>
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Log Presensi 5 Hari Terakhir</h2>
              <p class="card-subtitle">Riwayat kehadiran pribadi terbaru Anda</p>
            </div>
          </div>
          ${
            recent.length
              ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Masuk</th>
                    <th>Pulang</th>
                    <th>Jarak</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${recent
                    .map(
                      (r) => `
                    <tr>
                      <td>
                        <strong>${Formatters.formatDate(r.tanggal)}</strong><br/>
                        <span style="font-size:11px;color:var(--text-muted);">${Formatters.escapeHtml(r.kode_sesi || '')}</span>
                      </td>
                      <td>${Formatters.formatTime(r.clock_in)}</td>
                      <td>${Formatters.formatTime(r.clock_out)}</td>
                      <td>${r.jarak_meter ?? 0} m</td>
                      <td>${Formatters.statusBadge(r.status)}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          `
              : '<div class="empty-state">Belum ada catatan presensi.</div>'
          }
        </section>
      </div>
    `;
  }

  bindEvents() {
    this.container.querySelector('#btn-gps-real')?.addEventListener('click', () => {
      this.#detectDeviceGps();
    });

    this.container.querySelector('#btn-sync-hrd')?.addEventListener('click', async () => {
      await this.loadAndMount({ fetchGps: false });
      Toast.success(`Mode tersinkron dengan Panel HRD: ${this.#state.activeMode.toUpperCase()}`);
    });

    this.container.querySelectorAll('.hyb-choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.#state.selectedHybridChoice = btn.dataset.choice;
        this.mount();
      });
    });

    this.container.querySelector('#hybrid-req-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = this.container.querySelector('#btn-submit-hybrid');
      btn.disabled = true;
      try {
        await this.#api.post('/attendances/hybrid-request', {
          tipe: this.container.querySelector('#hyb-tipe').value,
          alasan: this.container.querySelector('#hyb-alasan').value
        });
        Toast.success('Permohonan izin Mode Hybrid dikirim ke Panel HRD. Menunggu konfirmasi HRD.');
        await this.loadAndMount({ fetchGps: false });
      } catch (err) {
        Toast.error(err.message);
      } finally {
        btn.disabled = false;
      }
    });

    this.container.querySelector('#btn-clock-in')?.addEventListener('click', async () => {
      if (this.#state.gps.status !== 'ready') {
        return Toast.warning('Deteksi GPS perangkat Anda terlebih dahulu.');
      }
      const catatan = this.container.querySelector('#presensi-catatan')?.value || '';
      try {
        await this.#api.post('/attendances/clock-in', {
          lat: this.#state.gps.lat,
          lng: this.#state.gps.lng,
          akurasiGps: this.#state.gps.akurasi || 5,
          isMockLocation: false,
          catatan
        });
        Toast.success('Clock-In presensi berhasil dicatat!');
        await this.loadAndMount({ fetchGps: false });
      } catch (err) {
        Toast.error(err.message);
      }
    });

    this.container.querySelector('#btn-clock-out')?.addEventListener('click', async () => {
      if (this.#state.gps.status !== 'ready') {
        return Toast.warning('Deteksi GPS perangkat Anda terlebih dahulu.');
      }
      try {
        await this.#api.post('/attendances/clock-out', {
          lat: this.#state.gps.lat,
          lng: this.#state.gps.lng,
          isMockLocation: false
        });
        Toast.success('Clock-Out pulang berhasil dicatat!');
        await this.loadAndMount({ fetchGps: false });
      } catch (err) {
        Toast.error(err.message);
      }
    });
  }
}
