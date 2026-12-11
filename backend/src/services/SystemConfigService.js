import { SystemConfigRepository } from '../repositories/SystemConfigRepository.js';
import { PengaturanSistem } from '../models/GeofenceZona.js';

/**
 * Service Pengaturan Sistem & Geofencing HRD (Layar 11 & Quick Switch Layar 03).
 */
export class SystemConfigService {
  #configRepo;

  constructor(configRepo = new SystemConfigRepository()) {
    this.#configRepo = configRepo;
  }

  async getConfig() {
    return this.#configRepo.getSingleton();
  }

  async updateConfig(adminHrd, payload) {
    const current = (await this.#configRepo.getSingleton()) || {};

    const namaLokasi = payload.namaLokasi ?? current.nama_lokasi ?? 'Fakultas Ilmu Komputer UPNVJ';
    const alamatLengkap =
      payload.alamatLengkap ??
      current.alamat_lengkap ??
      'Fakultas Ilmu Komputer, UPN Veteran Jakarta, Jl. RS. Fatmawati Raya, Pondok Labu, Jakarta Selatan.';
    const kantorLat = Number(payload.kantorLat ?? current.kantor_lat ?? -6.316082);
    const kantorLng = Number(payload.kantorLng ?? current.kantor_lng ?? 106.7949605);
    const radiusMeter = Number(payload.radiusMeter ?? current.radius_meter ?? 15.0);
    const kebijakanGeofence = payload.kebijakanGeofence ?? current.kebijakan_geofence ?? 'wfo_ketat';

    // Validasi OOP Composition (PengaturanSistem *-- GeofenceZona)
    const pengaturan = new PengaturanSistem({
      namaLokasi,
      kantorLat,
      kantorLng,
      radiusMeter,
      kebijakan: kebijakanGeofence
    });

    return this.#configRepo.updateSingleton({
      nama_lokasi: pengaturan.zonaUtama.namaLokasi,
      alamat_lengkap: alamatLengkap,
      kantor_lat: kantorLat,
      kantor_lng: kantorLng,
      radius_meter: pengaturan.zonaUtama.radiusMeter,
      kebijakan_geofence: pengaturan.kebijakan,
      jam_masuk: payload.jamMasuk ?? current.jam_masuk ?? '08:00:00',
      batas_tepat_waktu: payload.batasTepatWaktu ?? current.batas_tepat_waktu ?? '08:15:00',
      jam_pulang: payload.jamPulang ?? current.jam_pulang ?? '17:00:00',
      kuota_cuti_default: Number(payload.kuotaCutiDefault ?? current.kuota_cuti_default ?? 12),
      min_hari_pengajuan_cuti: Number(
        payload.minHariPengajuanCuti ?? current.min_hari_pengajuan_cuti ?? 3
      ),
      updated_by: adminHrd.id,
      updated_at: new Date().toISOString()
    });
  }
}
