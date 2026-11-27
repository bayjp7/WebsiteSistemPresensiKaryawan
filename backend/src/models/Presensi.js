import { ValidasiInputError } from '../exceptions/AppError.js';

/**
 * PBO P2 (Class & Object), P3 (Static Counter), P4 (Encapsulation).
 */
export class Presensi {
  static totalLogHariIni = 0;

  #id;
  #kodeSesi;
  #employeeId;
  #clockIn;
  #clockOut;
  #jarakMeter;
  #status;
  #catatanHrd;

  constructor({
    id = null,
    kodeSesi = null,
    employeeId,
    clockIn = null,
    clockOut = null,
    jarakMeter = 0,
    status = 'tepat_waktu',
    catatanHrd = ''
  }) {
    this.#id = id;
    this.#kodeSesi = kodeSesi || `#ATT-${Date.now().toString().slice(-6)}`;
    this.#employeeId = employeeId;
    this.#clockIn = clockIn;
    this.#clockOut = clockOut;
    this.#jarakMeter = jarakMeter;
    this.#status = status;
    this.#catatanHrd = catatanHrd;
    Presensi.totalLogHariIni++;
  }

  get kodeSesi() { return this.#kodeSesi; }
  get status() { return this.#status; }
  get jarakMeter() { return this.#jarakMeter; }

  catatMasuk(waktuMasuk = new Date(), batasJam = 8, batasMenit = 15) {
    this.#clockIn = waktuMasuk.toISOString();
    const menitMasuk = waktuMasuk.getHours() * 60 + waktuMasuk.getMinutes();
    const menitBatas = batasJam * 60 + batasMenit;
    this.#status = menitMasuk > menitBatas ? 'terlambat' : 'tepat_waktu';
  }

  catatPulang(waktuPulang = new Date()) {
    if (!this.#clockIn) {
      throw new ValidasiInputError('Tidak dapat Clock-Out sebelum melakukan Clock-In.');
    }
    this.#clockOut = waktuPulang.toISOString();
  }

  konfirmasiHRD(_hrdId, keputusan, catatan = '') {
    if (!['tepat_waktu', 'terlambat', 'dinas_luar'].includes(keputusan)) {
      throw new ValidasiInputError('Keputusan verifikasi HRD tidak valid.');
    }
    this.#status = keputusan;
    this.#catatanHrd = catatan;
    return this.toJSON();
  }

  toJSON() {
    return {
      id: this.#id,
      kodeSesi: this.#kodeSesi,
      employeeId: this.#employeeId,
      clockIn: this.#clockIn,
      clockOut: this.#clockOut,
      jarakMeter: this.#jarakMeter,
      status: this.#status,
      catatanHrd: this.#catatanHrd
    };
  }
}
