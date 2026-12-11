import { Pengajuan } from './Pengajuan.js';
import { KuotaCutiTidakCukupError, ValidasiInputError } from '../exceptions/AppError.js';

/**
 * PBO P5 & P7: Subclass CutiTahunan dengan aturan H-3 & pemotongan kuota cuti.
 */
export class CutiTahunan extends Pengajuan {
  #sisaKuotaSaatIni;
  #minHariH;

  constructor(params) {
    super(params);
    this.#sisaKuotaSaatIni = params.sisaKuotaSaatIni ?? 12;
    this.#minHariH = params.minHariH ?? 3;
  }

  validasiSyarat(hariReferensi = new Date()) {
    if (this.durasiHari > this.#sisaKuotaSaatIni) {
      throw new KuotaCutiTidakCukupError(this.#sisaKuotaSaatIni, this.durasiHari);
    }
    const start = new Date(this.tglMulai);
    const diffDays = Math.ceil((start - hariReferensi) / (1000 * 60 * 60 * 24));
    if (diffDays < this.#minHariH) {
      throw new ValidasiInputError(
        `Pengajuan Cuti Tahunan wajib dikirim minimal H-${this.#minHariH} sebelum tanggal mulai.`
      );
    }
    return true;
  }

  hitungDampakKuota() {
    return this.durasiHari;
  }
}

/**
 * PBO P5 & P7: Subclass IzinSakitSKD wajib melampirkan SKD jika > 1 hari.
 */
export class IzinSakitSKD extends Pengajuan {
  #lampiranUrl;

  constructor(params) {
    super(params);
    this.#lampiranUrl = params.lampiranUrl || null;
  }

  validasiSyarat() {
    if (this.durasiHari > 1 && !this.#lampiranUrl) {
      throw new ValidasiInputError(
        'Izin sakit lebih dari 1 hari wajib disertai Surat Keterangan Dokter (SKD).'
      );
    }
    return true;
  }

  hitungDampakKuota() {
    return 0; // Sakit tidak memotong kuota cuti tahunan
  }
}

/**
 * PBO P5 & P7: Subclass IzinKhusus (urusan keluarga/pribadi/dinas tanpa memotong cuti tahunan).
 */
export class IzinKhusus extends Pengajuan {
  #kategoriKhusus;

  constructor(params) {
    super(params);
    this.#kategoriKhusus = params.kategoriKhusus || 'Keperluan Pribadi / Keluarga';
  }

  get kategoriKhusus() {
    return this.#kategoriKhusus;
  }

  validasiSyarat() {
    if (this.durasiHari > 3) {
      throw new ValidasiInputError('Izin khusus maksimal 3 hari kerja per pengajuan.');
    }
    return true;
  }

  hitungDampakKuota() {
    return 0;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      kategoriKhusus: this.#kategoriKhusus
    };
  }
}

/**
 * PBO P5 & P7: Subclass KoreksiPresensi (Layar 10).
 */
export class KoreksiPresensi extends Pengajuan {
  #jamAktual;
  #jamLembur;

  constructor(params) {
    super(params);
    this.#jamAktual = params.jamAktual || '';
    this.#jamLembur = Number(params.jamLembur || 0);
  }

  validasiSyarat() {
    if (!this.#jamAktual) {
      throw new ValidasiInputError('Jam masuk & pulang aktual wajib diisi untuk koreksi presensi.');
    }
    return true;
  }

  hitungDampakKuota() {
    return 0;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      jamAktual: this.#jamAktual,
      jamLembur: this.#jamLembur
    };
  }
}
