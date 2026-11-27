import { ReportableContract, assertImplements } from '../interfaces/Contracts.js';

/**
 * PBO P13 (Aggregation: Divisi HAS-A daftar Karyawan, karyawan tetap independen)
 * + P10 (Interface Reportable).
 */
export class Divisi {
  #id;
  #kode;
  #nama;
  #kapasitasKursi;
  #anggota = []; // Aggregation: diisi dari luar via tambahAnggota()

  constructor({ id = null, kode, nama, kapasitasKursi = 10 }) {
    assertImplements(this, ReportableContract, 'Reportable');
    this.#id = id;
    this.#kode = kode;
    this.#nama = nama;
    this.#kapasitasKursi = kapasitasKursi;
  }

  get id() { return this.#id; }
  get kode() { return this.#kode; }
  get nama() { return this.#nama; }
  get kapasitasKursi() { return this.#kapasitasKursi; }
  get jumlahAnggota() { return this.#anggota.length; }

  tambahAnggota(karyawan) {
    if (!this.#anggota.some((k) => k.nip === karyawan.nip)) {
      this.#anggota.push(karyawan);
    }
  }

  getPersentaseTerisi() {
    return Number(((this.#anggota.length / this.#kapasitasKursi) * 100).toFixed(1));
  }

  cetakRingkasan() {
    return {
      kode: this.#kode,
      nama: this.#nama,
      terisi: `${this.#anggota.length} / ${this.#kapasitasKursi} Kursi`,
      persentase: `${this.getPersentaseTerisi()}%`
    };
  }
}
