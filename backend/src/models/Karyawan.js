import { Pengguna } from './Pengguna.js';
import { KuotaCutiTidakCukupError, ValidasiInputError } from '../exceptions/AppError.js';

/**
 * PBO P5 (Inheritance: Karyawan IS-A Pengguna) & P7 (Polymorphism Override).
 */
export class Karyawan extends Pengguna {
  #jabatan;
  #tipeIkatan;
  #kuotaCuti;
  #statusAkun;

  constructor({
    id = null,
    nip,
    nama,
    email,
    jabatan = 'Staff',
    tipeIkatan = 'tetap',
    kuotaCuti = 12,
    statusAkun = 'aktif'
  }) {
    super({ id, nip, nama, email, role: 'karyawan' });
    this.#jabatan = jabatan;
    this.#tipeIkatan = tipeIkatan;
    this.kuotaCuti = kuotaCuti;
    this.#statusAkun = statusAkun;
  }

  get jabatan() { return this.#jabatan; }
  get tipeIkatan() { return this.#tipeIkatan; }
  get kuotaCuti() { return this.#kuotaCuti; }
  get statusAkun() { return this.#statusAkun; }

  set kuotaCuti(nilai) {
    if (typeof nilai !== 'number' || nilai < 0 || nilai > 30) {
      throw new ValidasiInputError('Kuota cuti harus bernilai antara 0 hingga 30 hari.');
    }
    this.#kuotaCuti = nilai;
  }

  kurangiKuotaCuti(hari) {
    if (hari > this.#kuotaCuti) {
      throw new KuotaCutiTidakCukupError(this.#kuotaCuti, hari);
    }
    this.#kuotaCuti -= hari;
  }

  /** Override method abstract dari Pengguna */
  getHakAkses() {
    return ['presensi:mandiri', 'izin:ajukan', 'koreksi:ajukan', 'riwayat:pribadi'];
  }

  toJSON() {
    return {
      ...super.toJSON(),
      jabatan: this.#jabatan,
      tipeIkatan: this.#tipeIkatan,
      kuotaCuti: this.#kuotaCuti,
      statusAkun: this.#statusAkun
    };
  }
}
