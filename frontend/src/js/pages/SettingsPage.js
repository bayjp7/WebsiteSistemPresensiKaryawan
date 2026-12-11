import { BaseComponent } from '../components/BaseComponent.js';
import { GeofenceMapComponent } from '../components/GeofenceMapComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 11 - Pengaturan Sistem, Geofence & Aturan Cuti HRD (Figma 1:1).
 */
export class SettingsPage extends BaseComponent {
  #api;
  #navigate;
  #cfg = {};
  #selectedPolicy = 'wfo_ketat';
  #mapComponent = null;

  constructor(selector, { api, navigate }) {
    super(selector);
    this.#api = api;
    this.#navigate = navigate;
  }

  async loadAndMount() {
    try {
      const res = await this.#api.get('/configs');
      this.#cfg = res.data || {};
      this.#selectedPolicy = this.#cfg.kebijakan_geofence || 'wfo_ketat';
    } catch (err) {
      Toast.error(err.message);
    }
    this.mount();
  }

  render() {
    const c = this.#cfg;
    const radius = Number(c.radius_meter ?? 15);
    const kuota = Number(c.kuota_cuti_default ?? 12);
    const minH = Number(c.min_hari_pengajuan_cuti ?? 3);

    const policyCards = [
      { id: 'wfo_ketat', title: `Geofence Ketat (${radius}m)`, sub: 'Wajib di area FIK UPNVJ' },
      { id: 'hybrid_dinas_luar', title: 'Hybrid & Dinas Luar', sub: 'Kantor, Dinas Luar, atau Di Rumah (izin HRD)' },
      { id: 'darurat_wfh', title: 'Mode Darurat / WFH', sub: 'Bypass radius GPS sementara' }
    ];

    return `
      <div class="figma-form-grid">
        <!-- KOLOM KIRI: PARAMETER GEOFENCING & JAM KERJA -->
        <section class="card">
          <div class="card-header" style="margin-bottom:18px;">
            <h2 class="card-title" style="font-size:13px;text-transform:uppercase;letter-spacing:0.03em;">PARAMETER GEOFENCING KANTOR & JAM KERJA</h2>
            <span style="font-size:12px;color:var(--text-muted);">Berlaku untuk seluruh SDM</span>
          </div>

          <form id="settings-form" class="form-grid" style="gap:16px;">
            <div class="form-group">
              <label class="form-label">Kebijakan Validasi Radius Geofencing GPS</label>
              <input type="hidden" id="cfg-kebijakan" value="${this.#selectedPolicy}" />
              <div class="grid-3" style="gap:10px;">
                ${policyCards
                  .map(
                    (p) => `
                  <button type="button" class="portal-option cfg-pol-btn ${this.#selectedPolicy === p.id ? 'active' : ''}" data-pol="${p.id}">
                    <div class="portal-option-title">
                      <span class="portal-radio-dot"></span>
                      <span>${p.title}</span>
                    </div>
                    <div class="portal-option-sub">${p.sub}</div>
                  </button>
                `
                  )
                  .join('')}
              </div>
            </div>

            <div class="grid-3" style="gap:12px;">
              <div class="form-group">
                <label class="form-label" for="cfg-lat">Latitude Pusat Kantor</label>
                <input id="cfg-lat" type="number" step="any" class="form-control" value="${c.kantor_lat ?? -6.316082}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="cfg-lng">Longitude Pusat Kantor</label>
                <input id="cfg-lng" type="number" step="any" class="form-control" value="${c.kantor_lng ?? 106.7949605}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="cfg-radius">Radius Toleransi WFO (Meter)</label>
                <input id="cfg-radius" type="number" min="1" step="0.5" class="form-control" style="border-color:rgba(195,245,60,0.55);color:var(--brand-primary-lime);font-weight:700;" value="${radius}" required />
              </div>
            </div>

            <div class="form-group">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <label class="form-label">Peta Interaktif Titik Pusat Geofence (Klik peta / geser pin untuk pindah koordinat)</label>
                <button type="button" class="forgot-link" id="cfg-reset-upnvj" style="font-size:11px;">↻ Reset ke FIK UPNVJ</button>
              </div>
              <div id="settings-geofence-map-slot"></div>
            </div>

            <div class="grid-3" style="gap:12px;">
              <div class="form-group">
                <label class="form-label" for="cfg-masuk">Jam Masuk Shift</label>
                <input id="cfg-masuk" type="time" class="form-control" value="${(c.jam_masuk || '08:00:00').slice(0, 5)}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="cfg-batas">Batas Tepat Waktu</label>
                <input id="cfg-batas" type="time" class="form-control" value="${(c.batas_tepat_waktu || '08:15:00').slice(0, 5)}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="cfg-pulang">Jam Pulang Shift</label>
                <input id="cfg-pulang" type="time" class="form-control" value="${(c.jam_pulang || '17:00:00').slice(0, 5)}" required />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="cfg-lokasi">Nama Titik Pusat Geofence Kantor</label>
              <input id="cfg-lokasi" class="form-control" value="${Formatters.escapeHtml(c.nama_lokasi || 'Fakultas Ilmu Komputer UPNVJ')}" required />
            </div>

            <div class="form-group">
              <label class="form-label" for="cfg-alamat">Alamat Titik Pusat Geofence</label>
              <textarea id="cfg-alamat" class="form-control" rows="2" required>${Formatters.escapeHtml(c.alamat_lengkap || 'Fakultas Ilmu Komputer, UPN Veteran Jakarta, Pondok Labu, Jakarta Selatan.')}</textarea>
            </div>

            <div class="grid-2" style="gap:12px;">
              <div class="form-group">
                <label class="form-label" for="cfg-kuota">Kuota Cuti Tahunan Default (Hari)</label>
                <input id="cfg-kuota" type="number" min="0" max="30" class="form-control" value="${kuota}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="cfg-minh">Minimal Pengajuan Cuti (H-Hari)</label>
                <input id="cfg-minh" type="number" min="0" max="14" class="form-control" value="${minH}" required />
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:4px;">
              <button type="button" class="btn-secondary" id="cfg-gps-now">📍 Ambil GPS Perangkat</button>
              <button type="submit" class="btn-lime">✈ Simpan Konfigurasi Sistem</button>
            </div>
          </form>
        </section>

        <!-- KOLOM KANAN: PARAMETER AKTIF + STATUS INFRASTRUKTUR + CATATAN AUDIT -->
        <div class="figma-stack">
          <section class="card" style="padding:18px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <span class="kpi-label">PARAMETER KUOTA & TOLERANSI AKTIF</span>
              <span style="font-size:11.5px;font-weight:700;color:var(--text-primary);">Tahun Buku 2026</span>
            </div>
            <div class="grid-3" style="gap:10px;margin-bottom:10px;">
              <div>
                <div style="font-size:19px;font-weight:800;">${kuota} Hari</div>
                <div style="font-size:11px;color:var(--text-muted);">Kuota Cuti/Thn</div>
              </div>
              <div>
                <div style="font-size:19px;font-weight:800;color:var(--status-warning-amber);">15 Menit</div>
                <div style="font-size:11px;color:var(--text-muted);">Toleransi Masuk</div>
              </div>
              <div>
                <div style="font-size:19px;font-weight:800;color:var(--brand-primary-lime);">${radius} Meter</div>
                <div style="font-size:11px;color:var(--text-muted);">Radius Kantor</div>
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
              <span class="kpi-label">STATUS LAYANAN & KEAMANAN INFRASTRUKTUR</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;">
              <div class="sidebar-list-item">
                <div>
                  <strong>Geofence GPS Validator Engine v2.4</strong>
                  <span class="sub">${Formatters.escapeHtml(c.nama_lokasi || 'FIK UPNVJ')} • Haversine Real-Time</span>
                </div>
                <span class="badge badge-lime">✓ Online Aktif</span>
              </div>
              <div class="sidebar-list-item">
                <div>
                  <strong>Sinkronisasi 3 Mode Presensi HRD</strong>
                  <span class="sub">WFO Ketat, Hybrid (Konfirmasi), & WFH</span>
                </div>
                <span class="badge badge-lime">✓ Online Aktif</span>
              </div>
              <div class="sidebar-list-item">
                <div>
                  <strong>Supabase PostgreSQL & REST OOP API</strong>
                  <span class="sub">Sinkronisasi tabel presensi, pegawai, divisi & cuti</span>
                </div>
                <span class="badge badge-lime">✓ Online Aktif</span>
              </div>
            </div>
          </section>

          <div class="sop-card">
            <div class="sop-card-title">Catatan Audit Konfigurasi HRD</div>
            <p>
              Setiap perubahan titik koordinat kantor, radius geofence, atau kebijakan 3 mode presensi langsung tersinkronisasi ke panel presensi GPS seluruh karyawan secara real-time.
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
      statusText.textContent = `Server Core v2.4 • Geofence ${this.#cfg.radius_meter ?? 15}m Aktif`;
    }
    const actionsEl = document.querySelector('#topbar-page-actions');
    if (actionsEl) {
      actionsEl.innerHTML = `<button type="button" class="btn-secondary btn-sm" id="btn-back-hrd">← Kembali ke Panel HRD</button>`;
      actionsEl.querySelector('#btn-back-hrd')?.addEventListener('click', () => this.#navigate?.('/hrd/monitoring'));
    }

    this.#mapComponent?.destroy();
    this.#mapComponent = null;
    const mapSlot = this.container.querySelector('#settings-geofence-map-slot');
    const latInput = this.container.querySelector('#cfg-lat');
    const lngInput = this.container.querySelector('#cfg-lng');
    const radiusInput = this.container.querySelector('#cfg-radius');

    if (mapSlot) {
      this.#mapComponent = new GeofenceMapComponent(mapSlot, {
        officeLat: Number(latInput?.value ?? this.#cfg.kantor_lat ?? -6.316082),
        officeLng: Number(lngInput?.value ?? this.#cfg.kantor_lng ?? 106.7949605),
        officeName: this.#cfg.nama_lokasi || 'Fakultas Ilmu Komputer UPNVJ',
        radiusMeter: Number(radiusInput?.value ?? this.#cfg.radius_meter ?? 15),
        interactivePin: true,
        height: '240px',
        onPinChange: (newLat, newLng) => {
          if (latInput) latInput.value = newLat;
          if (lngInput) lngInput.value = newLng;
          Toast.success(`Titik kantor dipindahkan ke ${newLat}, ${newLng} (klik Simpan untuk menerapkan).`);
        }
      });
      this.#mapComponent.mount();
    }

    const syncMapFromInputs = () => {
      const lat = Number(latInput?.value);
      const lng = Number(lngInput?.value);
      const rad = Number(radiusInput?.value);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        this.#mapComponent?.updateOfficePoint(lat, lng, Number.isNaN(rad) ? null : rad);
      }
    };

    latInput?.addEventListener('change', syncMapFromInputs);
    lngInput?.addEventListener('change', syncMapFromInputs);
    radiusInput?.addEventListener('input', () => {
      const rad = Number(radiusInput.value);
      if (!Number.isNaN(rad) && rad >= 1) {
        this.#mapComponent?.updateRadius(rad);
      }
    });

    this.container.querySelector('#cfg-reset-upnvj')?.addEventListener('click', () => {
      if (latInput) latInput.value = '-6.316082';
      if (lngInput) lngInput.value = '106.7949605';
      this.#mapComponent?.updateOfficePoint(-6.316082, 106.7949605, Number(radiusInput?.value || 15));
      this.#mapComponent?.focusOffice();
      Toast.success('Koordinat dikembalikan ke Fakultas Ilmu Komputer UPNVJ.');
    });

    this.container.querySelectorAll('.cfg-pol-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.#selectedPolicy = btn.dataset.pol;
        this.mount();
      });
    });

    this.container.querySelector('#cfg-gps-now')?.addEventListener('click', () => {
      if (!navigator.geolocation) return Toast.warning('GPS browser tidak tersedia.');
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude.toFixed(6);
          const lng = pos.coords.longitude.toFixed(6);
          if (latInput) latInput.value = lat;
          if (lngInput) lngInput.value = lng;
          this.#mapComponent?.updateOfficePoint(Number(lat), Number(lng), Number(radiusInput?.value || 15));
          Toast.success('Koordinat GPS saat ini diisikan ke form & peta.');
        },
        (err) => Toast.error(err.message)
      );
    });

    this.container.querySelector('#settings-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await this.#api.put('/configs', {
          namaLokasi: this.container.querySelector('#cfg-lokasi').value,
          alamatLengkap: this.container.querySelector('#cfg-alamat').value,
          kantorLat: Number(this.container.querySelector('#cfg-lat').value),
          kantorLng: Number(this.container.querySelector('#cfg-lng').value),
          radiusMeter: Number(this.container.querySelector('#cfg-radius').value),
          kebijakanGeofence: this.container.querySelector('#cfg-kebijakan').value,
          jamMasuk: `${this.container.querySelector('#cfg-masuk').value}:00`,
          batasTepatWaktu: `${this.container.querySelector('#cfg-batas').value}:00`,
          jamPulang: `${this.container.querySelector('#cfg-pulang').value}:00`,
          kuotaCutiDefault: Number(this.container.querySelector('#cfg-kuota').value),
          minHariPengajuanCuti: Number(this.container.querySelector('#cfg-minh').value)
        });
        Toast.success('Pengaturan geofence & sistem berhasil diperbarui!');
        await this.loadAndMount();
      } catch (err) {
        Toast.error(err.message);
      }
    });
  }
}
