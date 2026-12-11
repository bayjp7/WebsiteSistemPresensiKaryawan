import { BaseComponent } from '../components/BaseComponent.js';
import { GeofenceMapComponent } from '../components/GeofenceMapComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 02 & 02B - Dashboard & Presensi Mandiri Karyawan (Figma 1:1).
 * 3 Mode sinkron otomatis dari Panel HRD: WFO, Hybrid, WFH.
 * Sumber koordinat murni dari GPS perangkat saat ini berada.
 */
export class EmployeeDashboardPage extends BaseComponent {
  #api;
  #user;
  #navigate;
  #focusHandler = null;
  #visualMode = 'map'; // 'map' | 'radar'
  #mapComponent = null;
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

  constructor(selector, { api, user, navigate }) {
    super(selector);
    this.#api = api;
    this.#user = user;
    this.#navigate = navigate;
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
            : 'Anda di luar radius kantor pada mode Hybrid. Ajukan izin Dinas Luar / Di Rumah dan tunggu konfirmasi HRD terlebih dahulu.';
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
        <div class="card-elevated" style="border-color:rgba(195,245,60,0.4);background:rgba(195,245,60,0.06);padding:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
            <strong style="color:var(--brand-primary-lime);font-size:12.5px;">Izin Hybrid Dikonfirmasi HRD</strong>
            ${Formatters.statusBadge(perm.jam_aktual || 'HYBRID_DINAS')}
          </div>
          <p style="font-size:11.5px;color:var(--text-secondary);">
            ${Formatters.escapeHtml(perm.alasan)} — <em>${Formatters.escapeHtml(perm.catatan_approval || 'Disetujui')}</em>
          </p>
        </div>
      `;
    }

    if (perm?.status === 'menunggu') {
      return `
        <div class="card-elevated" style="border-color:rgba(245,158,11,0.4);background:rgba(245,158,11,0.08);padding:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
            <strong style="color:var(--status-warning-amber);font-size:12.5px;">Menunggu Konfirmasi HRD</strong>
            ${Formatters.statusBadge(perm.jam_aktual || 'HYBRID_DINAS')}
          </div>
          <p style="font-size:11.5px;color:var(--text-secondary);">
            Permohonan (${Formatters.escapeHtml(perm.alasan)}) belum dikonfirmasi HRD. Presensi GPS di luar kantor belum dapat diterima.
          </p>
        </div>
      `;
    }

    const choice = this.#state.selectedHybridChoice;
    const isKantor = choice === 'HYBRID_KANTOR';

    return `
      <div class="card-elevated" style="border-color:rgba(56,189,248,0.35);padding:12px;">
        <div style="margin-bottom:8px;">
          <strong style="font-size:12px;color:var(--status-info-sky);">Pilihan Lokasi Mode Hybrid</strong>
          <p style="font-size:11px;color:var(--text-secondary);margin-top:2px;">
            ${
              perm?.status === 'ditolak'
                ? `Pengajuan luar kantor sebelumnya ditolak HRD (${Formatters.escapeHtml(perm.catatan_approval || '-')}). Pilih lokasi hari ini:`
                : 'Di Kantor langsung bisa presensi; Dinas Luar / Di Rumah wajib konfirmasi HRD.'
            }
          </p>
        </div>

        <div class="grid-3" style="gap:6px;margin-bottom:10px;">
          <button type="button" class="portal-option hyb-choice-btn ${choice === 'HYBRID_KANTOR' ? 'active' : ''}" data-choice="HYBRID_KANTOR" style="padding:8px 9px;">
            <div class="portal-option-title" style="font-size:11.5px;"><span class="portal-radio-dot"></span><span>Di Kantor</span></div>
            <div class="portal-option-sub" style="font-size:10px;">Radius kantor</div>
          </button>
          <button type="button" class="portal-option hyb-choice-btn ${choice === 'HYBRID_DINAS' ? 'active' : ''}" data-choice="HYBRID_DINAS" style="padding:8px 9px;">
            <div class="portal-option-title" style="font-size:11.5px;"><span class="portal-radio-dot"></span><span>Dinas Luar</span></div>
            <div class="portal-option-sub" style="font-size:10px;">Izin HRD</div>
          </button>
          <button type="button" class="portal-option hyb-choice-btn ${choice === 'HYBRID_WFH' ? 'active' : ''}" data-choice="HYBRID_WFH" style="padding:8px 9px;">
            <div class="portal-option-title" style="font-size:11.5px;"><span class="portal-radio-dot"></span><span>Di Rumah</span></div>
            <div class="portal-option-sub" style="font-size:10px;">Izin HRD</div>
          </button>
        </div>

        ${
          isKantor
            ? `
          <div style="font-size:11.5px;color:var(--brand-primary-lime);background:rgba(195,245,60,0.06);border:1px solid rgba(195,245,60,0.25);padding:8px 10px;border-radius:8px;">
            <strong>Hybrid — Di Kantor:</strong> Langsung tekan Clock-In saat berada di dalam radius kantor tanpa menunggu konfirmasi HRD.
          </div>
        `
            : `
          <form id="hybrid-req-form" class="form-grid" style="gap:8px;">
            <input type="hidden" id="hyb-tipe" value="${Formatters.escapeHtml(choice)}" />
            <input id="hyb-alasan" class="form-control" style="padding:8px 10px;font-size:12px;" placeholder="${choice === 'HYBRID_WFH' ? 'Alasan bekerja dari rumah hari ini...' : 'Lokasi & keperluan dinas luar hari ini...'}" required />
            <button type="submit" class="btn-secondary btn-sm" id="btn-submit-hybrid" style="justify-self:start;">
              Ajukan Konfirmasi ${choice === 'HYBRID_WFH' ? 'Di Rumah' : 'Dinas Luar'} ke HRD
            </button>
          </form>
        `
        }
      </div>
    `;
  }

  #renderRadarVisual(evalGeo, config, gps) {
    const initials = Formatters.initials(this.#user?.nama || 'RS');
    const ratio = evalGeo.jarak !== null ? Math.min(1.45, evalGeo.jarak / Math.max(1, evalGeo.batas)) : 0.45;
    const clampedPx = Math.min(72, Math.max(14, ratio * 52));
    const userX = 160 + clampedPx * 0.72;
    const userY = 92 - clampedPx * 0.58;
    const isZoneOk = evalGeo.canSubmit;
    const jarakLabel = evalGeo.jarak !== null ? `${evalGeo.jarak.toFixed(0)}m` : '—';
    const latText = gps.status === 'ready' ? gps.lat.toFixed(5) : Number(config?.kantor_lat ?? -6.316082).toFixed(5);
    const lngText = gps.status === 'ready' ? gps.lng.toFixed(5) : Number(config?.kantor_lng ?? 106.7949605).toFixed(5);
    const isMap = this.#visualMode === 'map';

    return `
      <section class="card" style="padding:18px;">
        <div class="card-header" style="margin-bottom:10px;">
          <span class="kpi-label" style="font-size:11.5px;color:var(--text-secondary);">PETA & RADAR GEOFENCING GPS</span>
          <div style="display:flex;align-items:center;gap:6px;">
            <div class="map-view-toggle">
              <button type="button" class="map-toggle-btn ${isMap ? 'active' : ''}" id="emp-mode-map">Peta</button>
              <button type="button" class="map-toggle-btn ${!isMap ? 'active' : ''}" id="emp-mode-radar">Radar</button>
            </div>
            <button type="button" class="btn-secondary btn-sm" id="btn-gps-real" style="padding:4px 9px;font-size:11px;" ${gps.status === 'loading' ? 'disabled' : ''}>
              ${gps.status === 'loading' ? 'Mendeteksi...' : '↻ GPS'}
            </button>
          </div>
        </div>

        ${
          isMap
            ? `
          <div class="map-toolbar-row">
            <span class="badge ${isZoneOk ? 'badge-lime' : 'badge-red'}" style="font-size:10px;">
              ${isZoneOk ? `IN-ZONE (≤ ${evalGeo.batas}m)` : `OUT-OF-ZONE (${jarakLabel})`}
            </span>
            <div class="map-action-pills">
              <button type="button" class="btn-secondary btn-sm" id="btn-map-focus-office" style="padding:3px 8px;font-size:10.5px;">Fokus Kantor</button>
              <button type="button" class="btn-secondary btn-sm" id="btn-map-focus-user" style="padding:3px 8px;font-size:10.5px;" ${gps.status !== 'ready' ? 'disabled' : ''}>Lokasi Saya</button>
            </div>
          </div>

          <div id="emp-geofence-map-slot"></div>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:10px;">
            <span class="badge badge-muted" style="font-size:10px;border-radius:6px;">Radius Geofence: ${evalGeo.batas.toFixed(1)}m</span>
            <span class="badge badge-lime" style="font-size:10px;border-radius:6px;">GPS: ${gps.status === 'ready' ? 'Aktif Perangkat' : 'Mendeteksi...'}</span>
          </div>
        `
            : `
          <div class="radar-canvas-box">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;position:relative;z-index:2;">
              <span class="badge badge-muted" style="font-size:10px;background:#12161E;">
                <span style="width:6px;height:6px;border-radius:50%;background:var(--brand-primary-lime);display:inline-block;"></span>
                MODE: ${this.#state.activeMode.toUpperCase()}
              </span>
              <span class="badge ${isZoneOk ? 'badge-lime' : 'badge-red'}" style="font-size:10px;">
                ${isZoneOk ? `IN-ZONE (≤ ${evalGeo.batas}m)` : `OUT-OF-ZONE (${jarakLabel})`}
              </span>
            </div>

            <svg viewBox="0 0 320 184" width="100%" height="168" style="display:block;">
              <defs>
                <radialGradient id="radarGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stop-color="#C3F53C" stop-opacity="0.18"/>
                  <stop offset="100%" stop-color="#C3F53C" stop-opacity="0"/>
                </radialGradient>
              </defs>
              <circle cx="160" cy="92" r="68" fill="url(#radarGlow)" />
              <circle cx="160" cy="92" r="64" fill="none" stroke="rgba(195,245,60,0.45)" stroke-width="1.2" stroke-dasharray="4 4"/>
              <circle cx="160" cy="92" r="42" fill="none" stroke="rgba(195,245,60,0.28)" stroke-width="1" stroke-dasharray="3 3"/>
              <circle cx="160" cy="92" r="20" fill="none" stroke="rgba(195,245,60,0.2)" stroke-width="1"/>
              <line x1="160" y1="92" x2="${userX.toFixed(1)}" y2="${userY.toFixed(1)}" stroke="${isZoneOk ? '#C3F53C' : '#EF4444'}" stroke-width="1.5" stroke-dasharray="3 3"/>
              <text x="160" y="22" fill="#C3F53C" font-size="9" font-weight="600" text-anchor="middle">${evalGeo.batas}m Batas WFO</text>
              <circle cx="160" cy="92" r="5" fill="#C3F53C"/>
              <circle cx="160" cy="92" r="10" fill="rgba(195,245,60,0.2)"/>
              <rect x="78" y="99" width="76" height="20" rx="5" fill="#131822" stroke="#252E3D"/>
              <text x="116" y="112" fill="#CBD5E1" font-size="8.5" text-anchor="middle">FIK UPNVJ</text>

              <circle cx="${userX.toFixed(1)}" cy="${userY.toFixed(1)}" r="10" fill="${isZoneOk ? 'rgba(56,189,248,0.22)' : 'rgba(239,68,68,0.25)'}"/>
              <circle cx="${userX.toFixed(1)}" cy="${userY.toFixed(1)}" r="4.5" fill="${isZoneOk ? '#38BDF8' : '#EF4444'}"/>
              <rect x="${Math.min(220, userX + 8).toFixed(1)}" y="${Math.max(26, userY - 11).toFixed(1)}" width="92" height="20" rx="5" fill="#101B29" stroke="${isZoneOk ? '#38BDF8' : '#EF4444'}"/>
              <text x="${Math.min(266, userX + 54).toFixed(1)}" y="${Math.max(39, userY + 2).toFixed(1)}" fill="${isZoneOk ? '#38BDF8' : '#FCA5A5'}" font-size="8.5" font-weight="600" text-anchor="middle">Anda (${initials} • ${jarakLabel})</text>
            </svg>

            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px;">
              <span class="badge badge-muted" style="font-size:10px;border-radius:6px;">Radius Geofence: ${evalGeo.batas.toFixed(1)}m</span>
              <span class="badge badge-lime" style="font-size:10px;border-radius:6px;">GPS: ${gps.status === 'ready' ? 'Aktif Perangkat' : 'Mendeteksi...'}</span>
            </div>
          </div>
        `
        }

        <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);margin-top:10px;">
          <span>Akurasi Sinyal GPS: ${gps.status === 'ready' ? `±${gps.akurasi} Meter` : '—'}</span>
          <span style="font-variant-numeric:tabular-nums;">Lat: ${latText} | Long: ${lngText}</span>
        </div>
      </section>
    `;
  }

  #updateTopbarPills(evalGeo, config) {
    const statusPill = document.querySelector('#topbar-status-pill');
    const statusText = document.querySelector('#topbar-status-text');
    if (statusPill && statusText) {
      statusPill.className = `status-live-pill ${evalGeo.canSubmit ? '' : 'amber'}`;
      const locName = config?.nama_lokasi || 'FIK UPNVJ';
      const distStr = evalGeo.jarak !== null ? ` (${evalGeo.jarak.toFixed(0)}m)` : '';
      statusText.textContent = evalGeo.canSubmit
        ? `GPS Valid: ${locName}${distStr}`
        : `Mode ${this.#state.activeMode.toUpperCase()}: ${locName}${distStr}`;
    }
  }

  render() {
    const { config, today, recent, activeMode, gps } = this.#state;
    const evalGeo = this.#getGeofenceEvaluation();
    const sisaCuti = Math.max(0, (this.#user?.kuotaCutiTahunan ?? 12) - (this.#user?.kuotaCutiTerpakai ?? 0));
    const sudahClockIn = Boolean(today?.clock_in);
    const sudahClockOut = Boolean(today?.clock_out);

    const hadirBulanIni = Math.max(recent.length, 1);
    const tepatCount = recent.filter((r) => r.status === 'tepat_waktu' || r.status === 'dinas_luar').length;
    const telatCount = recent.filter((r) => r.status === 'terlambat').length;
    const hadirPct = Math.min(100, Math.round((hadirBulanIni / Math.max(hadirBulanIni, 22)) * 1000) / 10);

    const modes = [
      { id: 'wfo', title: 'WFO', sub: 'Radius kantor' },
      { id: 'hybrid', title: 'Hybrid', sub: 'Kantor/Dinas/Rumah' },
      { id: 'wfh', title: 'WFH', sub: 'Bebas radius' }
    ];

    const nowClock = new Date().toLocaleTimeString('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });

    const lokasiTitle = config?.nama_lokasi || 'Fakultas Ilmu Komputer UPNVJ';
    const batasMasuk = config?.batas_tepat_waktu?.slice(0, 5) || '08:15';

    return `
      <div class="figma-dash-grid">
        <!-- KOLOM KIRI: PRESENSI HARI INI + RADAR GEOFENCING -->
        <div class="figma-stack">
          <section class="card" style="display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <span class="kpi-label">PRESENSI HARI INI</span>
              ${
                sudahClockIn && !sudahClockOut
                  ? '<span class="badge badge-lime">● Sesi Kerja Aktif</span>'
                  : sudahClockOut
                    ? '<span class="badge badge-sky">✓ Sesi Selesai</span>'
                    : '<span class="badge badge-amber">● Belum Clock-In</span>'
              }
            </div>

            <div>
              <div class="hero-clock-display">
                <span class="hero-clock-digits" id="hero-live-clock">${nowClock}</span>
                <span class="hero-clock-tz">WIB</span>
              </div>
              <p style="font-size:12px;color:var(--text-secondary);margin-top:4px;">
                ${
                  sudahClockIn
                    ? `Tercatat Masuk: ${Formatters.formatTime(today.clock_in)} • ${Formatters.escapeHtml(today.kode_sesi || 'Aktif')}`
                    : `Batas masuk tepat waktu: ${batasMasuk} WIB • Mode HRD: ${activeMode.toUpperCase()}`
                }
              </p>
            </div>

            <!-- 3 MODE PRESENSI SINKRON OTOMATIS DARI HRD (DIPERTAHANKAN) -->
            <div>
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
                <span style="font-size:11px;color:var(--text-muted);font-weight:600;">MODE AKTIF PANEL HRD</span>
                <button type="button" class="forgot-link" id="btn-sync-hrd" style="font-size:11px;">↻ Sinkron HRD</button>
              </div>
              <div class="grid-3" style="gap:6px;">
                ${modes
                  .map((m) => {
                    const isActive = activeMode === m.id;
                    return `
                      <div class="portal-option ${isActive ? 'active' : ''}" style="padding:8px 9px;cursor:default;opacity:${isActive ? '1' : '0.48'};">
                        <div class="portal-option-title" style="font-size:11.5px;">
                          <span class="portal-radio-dot"></span>
                          <span>${m.title}</span>
                        </div>
                        <div class="portal-option-sub" style="font-size:10px;">${m.sub}</div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>

            <!-- KOTAK VERIFIKASI LOKASI GPS PERANGKAT -->
            <div class="card-elevated" style="background:#0D1016;padding:12px 14px;border-color:${evalGeo.canSubmit ? 'rgba(195,245,60,0.3)' : 'rgba(239,68,68,0.35)'};">
              <div style="display:flex;align-items:flex-start;gap:10px;">
                <span style="display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:1px;" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                      <clipPath id="attendify-gmaps-pin">
                        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
                      </clipPath>
                    </defs>
                    <g clip-path="url(#attendify-gmaps-pin)">
                      <rect x="4" y="1" width="16" height="22" fill="#34A853"/>
                      <polygon points="4,7 12,9 8.8,17.2 4,17.2" fill="#FBBC04"/>
                      <polygon points="4,1 11.2,1 12,9 4,7.8" fill="#EA4335"/>
                      <polygon points="10.8,1 15.8,1 12,9 9.5,5.2" fill="#1A73E8"/>
                      <polygon points="15.2,1 20,1 20,12.2 12,9" fill="#4285F4"/>
                    </g>
                    <circle cx="12" cy="9" r="2.8" fill="#FFFFFF"/>
                  </svg>
                </span>
                <div style="flex:1;min-width:0;">
                  <div style="font-size:12.5px;font-weight:700;color:${evalGeo.canSubmit ? 'var(--brand-primary-lime)' : '#FCA5A5'};">
                    ${
                      sudahClockIn
                        ? `Presensi Masuk Tervalidasi (${Formatters.escapeHtml(today.kode_sesi || 'Aktif')})`
                        : evalGeo.canSubmit
                          ? 'Lokasi Presensi Terverifikasi'
                          : 'Validasi Lokasi GPS Perangkat'
                    }
                  </div>
                  <div style="font-size:11.5px;color:var(--text-primary);margin-top:3px;">
                    ${Formatters.escapeHtml(lokasiTitle)} • Jarak: ${evalGeo.jarak !== null ? `${evalGeo.jarak.toFixed(1)}m` : 'Mendeteksi...'}
                  </div>
                  <div style="font-size:11px;color:var(--text-secondary);margin-top:2px;">
                    ${
                      gps.status === 'error'
                        ? Formatters.escapeHtml(gps.errorMsg)
                        : Formatters.escapeHtml(evalGeo.reason)
                    }
                  </div>
                </div>
              </div>
            </div>

            ${this.#renderHybridPanel()}

            <div class="form-group" style="gap:4px;">
              <input id="presensi-catatan" class="form-control" style="padding:9px 12px;font-size:12.5px;" placeholder="Catatan kehadiran (opsional)..." />
            </div>

            <!-- TOMBOL AKSI CLOCK IN & CLOCK OUT (FIGMA 02 / 02B) -->
            <div style="display:flex;flex-direction:column;gap:9px;">
              ${
                sudahClockIn
                  ? `<button type="button" class="btn-lime-outline btn-full" id="btn-clock-in" disabled>⚡ SUDAH CLOCK IN (${Formatters.formatTime(today.clock_in)})</button>`
                  : `<button type="button" class="btn-lime btn-full" id="btn-clock-in" style="padding:12px 18px;" ${gps.status !== 'ready' ? 'disabled' : ''}>⚡ CLOCK IN (ABSEN MASUK)</button>`
              }
              <button
                type="button"
                class="${sudahClockIn && !sudahClockOut ? 'btn-amber' : 'btn-secondary'} btn-full"
                id="btn-clock-out"
                style="padding:11px 18px;"
                ${!sudahClockIn || sudahClockOut || gps.status !== 'ready' ? 'disabled' : ''}
              >
                🕒 ${sudahClockOut ? `SUDAH CLOCK OUT (${Formatters.formatTime(today.clock_out)})` : sudahClockIn ? 'CLOCK OUT (ABSEN PULANG SEKARANG)' : 'CLOCK OUT (ABSEN PULANG)'}
              </button>
            </div>
          </section>

          ${this.#renderRadarVisual(evalGeo, config, gps)}
        </div>

        <!-- KOLOM KANAN: 4 KPI CARDS + RIWAYAT PRESENSI MANDIRI -->
        <div class="figma-stack">
          <div class="grid-4">
            <div class="kpi-card">
              <div class="kpi-head">
                <span class="kpi-label">HADIR BULAN INI</span>
                <span class="badge badge-lime" style="font-size:10px;padding:2px 7px;">${hadirPct}% Hadir</span>
              </div>
              <div class="kpi-value-row">
                <span class="kpi-value">${hadirBulanIni}</span>
                <span class="kpi-unit">Hari</span>
              </div>
            </div>
            <div class="kpi-card">
              <div class="kpi-head">
                <span class="kpi-label">TEPAT WAKTU</span>
                <span class="badge badge-lime" style="font-size:10px;padding:2px 7px;">Disiplin Baik</span>
              </div>
              <div class="kpi-value-row">
                <span class="kpi-value">${tepatCount}</span>
                <span class="kpi-unit">Sesi</span>
              </div>
            </div>
            <div class="kpi-card">
              <div class="kpi-head">
                <span class="kpi-label">TERLAMBAT</span>
                <span class="badge badge-amber" style="font-size:10px;padding:2px 7px;">${telatCount > 0 ? 'Perlu Perhatian' : '0 Menit'}</span>
              </div>
              <div class="kpi-value-row">
                <span class="kpi-value">${telatCount}</span>
                <span class="kpi-unit">Kali</span>
              </div>
            </div>
            <div class="kpi-card">
              <div class="kpi-head">
                <span class="kpi-label">SISA CUTI TAHUNAN</span>
                <span class="badge badge-muted" style="font-size:10px;padding:2px 7px;">Aktif 2026</span>
              </div>
              <div class="kpi-value-row">
                <span class="kpi-value">${sisaCuti}</span>
                <span class="kpi-unit">Hari</span>
              </div>
            </div>
          </div>

          <section class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title" style="text-transform:uppercase;font-size:13.5px;letter-spacing:0.02em;">RIWAYAT PRESENSI MANDIRI (5 HARI KERJA TERAKHIR)</h2>
                <p class="card-subtitle">Data presensi tervalidasi sensor GPS dan tercatat otomatis ke database Supabase.</p>
              </div>
              <button type="button" class="btn-secondary btn-sm" id="btn-go-leaves" style="color:var(--brand-primary-lime);border-color:rgba(195,245,60,0.3);">
                + Ajukan Izin / Cuti
              </button>
            </div>

            ${
              recent.length
                ? `
              <div class="figma-table-wrap">
                <table class="figma-table">
                  <thead>
                    <tr>
                      <th>TANGGAL & HARI</th>
                      <th>CLOCK IN</th>
                      <th>CLOCK OUT</th>
                      <th>DURASI KERJA</th>
                      <th>VALIDASI GPS</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${recent
                      .map(
                        (r) => `
                      <tr>
                        <td><strong>${Formatters.formatDate(r.tanggal)}</strong></td>
                        <td><strong style="color:var(--brand-primary-lime);">${Formatters.formatTime(r.clock_in)}</strong></td>
                        <td style="color:var(--text-secondary);">${r.clock_out ? Formatters.formatTime(r.clock_out) : 'Sedang Bekerja'}</td>
                        <td style="color:var(--text-secondary);">${Formatters.formatDuration(r.clock_in, r.clock_out)}</td>
                        <td style="color:var(--text-secondary);">${Formatters.escapeHtml(r.lokasi_label || 'FIK UPNVJ')} (${r.jarak_meter ?? 0}m)</td>
                        <td>${Formatters.statusBadge(r.status)}</td>
                      </tr>
                    `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            `
                : '<div class="empty-state">Belum ada catatan presensi terbaru.</div>'
            }
          </section>
        </div>
      </div>
    `;
  }

  bindEvents() {
    const evalGeo = this.#getGeofenceEvaluation();
    this.#updateTopbarPills(evalGeo, this.#state.config);

    this.#mapComponent?.destroy();
    this.#mapComponent = null;

    if (this.#visualMode === 'map') {
      const mapSlot = this.container.querySelector('#emp-geofence-map-slot');
      if (mapSlot) {
        const cfg = this.#state.config || {};
        const gps = this.#state.gps;
        this.#mapComponent = new GeofenceMapComponent(mapSlot, {
          officeLat: cfg.kantor_lat ?? -6.316082,
          officeLng: cfg.kantor_lng ?? 106.7949605,
          officeName: cfg.nama_lokasi || 'Fakultas Ilmu Komputer UPNVJ',
          radiusMeter: Number(cfg.radius_meter ?? 15),
          userLat: gps.status === 'ready' ? gps.lat : null,
          userLng: gps.status === 'ready' ? gps.lng : null,
          userAccuracy: gps.status === 'ready' ? gps.akurasi : null,
          userLabel: `Anda (${this.#user?.nama || 'Karyawan'})`,
          userValid: evalGeo.canSubmit,
          height: '235px'
        });
        this.#mapComponent.mount();
      }
    }

    this.container.querySelector('#emp-mode-map')?.addEventListener('click', () => {
      if (this.#visualMode !== 'map') {
        this.#visualMode = 'map';
        this.mount();
      }
    });
    this.container.querySelector('#emp-mode-radar')?.addEventListener('click', () => {
      if (this.#visualMode !== 'radar') {
        this.#visualMode = 'radar';
        this.mount();
      }
    });
    this.container.querySelector('#btn-map-focus-office')?.addEventListener('click', () => {
      this.#mapComponent?.focusOffice();
    });
    this.container.querySelector('#btn-map-focus-user')?.addEventListener('click', () => {
      this.#mapComponent?.focusUser();
    });

    this.container.querySelector('#btn-go-leaves')?.addEventListener('click', () => {
      this.#navigate?.('/leaves');
    });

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
