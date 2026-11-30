import { BaseComponent } from '../components/BaseComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 11 - Pengaturan Sistem & Geofence HRD (`PengaturanSistem *-- GeofenceZona`).
 */
export class SettingsPage extends BaseComponent {
  #api;
  #cfg = {};

  constructor(selector, { api }) {
    super(selector);
    this.#api = api;
  }

  async loadAndMount() {
    try {
      const res = await this.#api.get('/configs');
      this.#cfg = res.data || {};
    } catch (err) {
      Toast.error(err.message);
    }
    this.mount();
  }

  render() {
    const c = this.#cfg;
    return `
      <section class="card" style="max-width:860px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">Pengaturan Geofence Kantor & Aturan Presensi (Layar 11)</h2>
            <p class="card-subtitle">Komposisi OOP <code>PengaturanSistem *-- GeofenceZona</code></p>
          </div>
          ${Formatters.statusBadge(c.kebijakan_geofence || 'wfo_ketat')}
        </div>

        <form id="settings-form" class="form-grid">
          <div class="grid-2">
            <div class="form-group">
              <label class="form-label" for="cfg-lokasi">Nama Lokasi Kantor</label>
              <input id="cfg-lokasi" class="form-control" value="${Formatters.escapeHtml(c.nama_lokasi || '')}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="cfg-kebijakan">Kebijakan Geofencing</label>
              <select id="cfg-kebijakan" class="form-control">
                <option value="wfo_ketat" ${c.kebijakan_geofence === 'wfo_ketat' ? 'selected' : ''}>WFO Ketat (Wajib di dalam radius kantor)</option>
                <option value="hybrid_dinas_luar" ${c.kebijakan_geofence === 'hybrid_dinas_luar' ? 'selected' : ''}>Hybrid (Di Kantor, Dinas Luar, atau Di Rumah — luar kantor wajib konfirmasi HRD)</option>
                <option value="darurat_wfh" ${c.kebijakan_geofence === 'darurat_wfh' ? 'selected' : ''}>WFH (Otomatis mode WFH di panel karyawan)</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="cfg-alamat">Alamat Lengkap Kantor</label>
            <textarea id="cfg-alamat" class="form-control" rows="2" required>${Formatters.escapeHtml(c.alamat_lengkap || '')}</textarea>
          </div>

          <div class="grid-3">
            <div class="form-group">
              <label class="form-label" for="cfg-lat">Latitude Kantor</label>
              <input id="cfg-lat" type="number" step="any" class="form-control" value="${c.kantor_lat ?? -6.316082}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="cfg-lng">Longitude Kantor</label>
              <input id="cfg-lng" type="number" step="any" class="form-control" value="${c.kantor_lng ?? 106.7949605}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="cfg-radius">Radius Geofence (Meter)</label>
              <input id="cfg-radius" type="number" min="1" step="0.5" class="form-control" value="${c.radius_meter ?? 15}" required />
            </div>
          </div>

          <div class="grid-3">
            <div class="form-group">
              <label class="form-label" for="cfg-masuk">Jam Masuk</label>
              <input id="cfg-masuk" type="time" class="form-control" value="${(c.jam_masuk || '08:00:00').slice(0, 5)}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="cfg-batas">Batas Tepat Waktu</label>
              <input id="cfg-batas" type="time" class="form-control" value="${(c.batas_tepat_waktu || '08:15:00').slice(0, 5)}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="cfg-pulang">Jam Pulang</label>
              <input id="cfg-pulang" type="time" class="form-control" value="${(c.jam_pulang || '17:00:00').slice(0, 5)}" required />
            </div>
          </div>

          <div class="grid-2">
            <div class="form-group">
              <label class="form-label" for="cfg-kuota">Kuota Cuti Tahunan Default (Hari)</label>
              <input id="cfg-kuota" type="number" min="0" max="30" class="form-control" value="${c.kuota_cuti_default ?? 12}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="cfg-minh">Minimal Pengajuan Cuti (H-Hari)</label>
              <input id="cfg-minh" type="number" min="0" max="14" class="form-control" value="${c.min_hari_pengajuan_cuti ?? 3}" required />
            </div>
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="submit" class="btn-lime">Simpan Pengaturan Sistem</button>
            <button type="button" class="btn-secondary" id="cfg-gps-now">Ambil Koordinat GPS Saat Ini</button>
          </div>
        </form>
      </section>
    `;
  }

  bindEvents() {
    this.container.querySelector('#cfg-gps-now')?.addEventListener('click', () => {
      if (!navigator.geolocation) return Toast.warning('GPS browser tidak tersedia.');
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          this.container.querySelector('#cfg-lat').value = pos.coords.latitude.toFixed(6);
          this.container.querySelector('#cfg-lng').value = pos.coords.longitude.toFixed(6);
          Toast.success('Koordinat GPS saat ini diisikan ke form.');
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
