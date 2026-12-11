import {
  DiluarRadiusGeofenceError,
  MockLocationTerdeteksiError,
  ValidasiInputError
} from '../exceptions/AppError.js';

/**
 * PBO P13 (Composition: dibuat dan dimiliki sepenuhnya oleh PengaturanSistem)
 * + P4 (Encapsulation).
 */
export class GeofenceZona {
  #namaLokasi;
  #kantorLat;
  #kantorLng;
  #radiusMeter;

  constructor(namaLokasi, kantorLat, kantorLng, radiusMeter = 15.0) {
    this.#namaLokasi = namaLokasi;
    this.#kantorLat = Number(kantorLat);
    this.#kantorLng = Number(kantorLng);
    this.radiusMeter = Number(radiusMeter);
  }

  get namaLokasi() { return this.#namaLokasi; }
  get radiusMeter() { return this.#radiusMeter; }

  set radiusMeter(meter) {
    if (Number.isNaN(meter) || meter <= 0) {
      throw new ValidasiInputError('Radius geofence harus lebih besar dari 0 meter.');
    }
    this.#radiusMeter = meter;
  }

  /**
   * Menghitung jarak koordinat user ke titik kantor menggunakan rumus Haversine (meter).
   */
  hitungJarakHaversine(userLat, userLng) {
    const R = 6371000;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(userLat - this.#kantorLat);
    const dLng = toRad(userLng - this.#kantorLng);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(this.#kantorLat)) *
        Math.cos(toRad(userLat)) *
        Math.sin(dLng / 2) ** 2;
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  validasiKoordinat(userLat, userLng, isMockLocation = false) {
    if (isMockLocation) {
      throw new MockLocationTerdeteksiError();
    }
    const jarak = this.hitungJarakHaversine(userLat, userLng);
    if (jarak > this.#radiusMeter) {
      throw new DiluarRadiusGeofenceError(jarak, this.#radiusMeter);
    }
    return { valid: true, jarakMeter: Number(jarak.toFixed(1)) };
  }
}

/**
 * PBO P13 (Composition): PengaturanSistem menginstansiasi GeofenceZona di dalam constructor.
 */
export class PengaturanSistem {
  #zonaUtama;
  #kebijakan;

  constructor({
    namaLokasi = 'Fakultas Ilmu Komputer UPNVJ',
    kantorLat = -6.316082,
    kantorLng = 106.7949605,
    radiusMeter = 15.0,
    kebijakan = 'wfo_ketat'
  } = {}) {
    // Composition: part dibuat langsung di constructor whole
    this.#zonaUtama = new GeofenceZona(namaLokasi, kantorLat, kantorLng, radiusMeter);
    this.#kebijakan = kebijakan;
  }

  get zonaUtama() { return this.#zonaUtama; }
  get kebijakan() { return this.#kebijakan; }

  validasiLokasiKaryawan(lat, lng, isMock = false) {
    if (this.#kebijakan === 'darurat_wfh') {
      return { valid: true, jarakMeter: 0, mode: 'darurat_wfh' };
    }
    return this.#zonaUtama.validasiKoordinat(lat, lng, isMock);
  }
}
