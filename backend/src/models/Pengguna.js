import { ValidasiInputError } from '../exceptions/AppError.js';

/**
 * PBO P9 (Abstract Class), P4 (Encapsulation), P3 (Static Member).
 * Tidak dapat diinstansiasi langsung dengan `new Pengguna(...)`.
 */
export class Pengguna {
  static totalPenggunaAktif = 0;

  #id;
  #nip;
  #nama;
  #email;
  #role;

  constructor({ id = null, nip, nama, email, role = 'karyawan' }) {
    if (new.target === Pengguna) {
      throw new TypeError('Abstract class Pengguna tidak dapat diinstansiasi langsung.');
    }
    this.#id = id;
    this.nip = nip;
    this.nama = nama;
    this.email = email;
    this.#role = role;
    Pengguna.totalPenggunaAktif++;
  }

  /** PBO P3: Static Utility Method */
  static isNipValid(nip) {
    return typeof nip === 'string' && /^\d{8,15}$/.test(nip.trim());
  }

  get id() { return this.#id; }
  get nip() { return this.#nip; }
  get nama() { return this.#nama; }
  get email() { return this.#email; }
  get role() { return this.#role; }

  set nip(value) {
    if (!Pengguna.isNipValid(value)) {
      throw new ValidasiInputError('Format NIP tidak valid (harus 8-15 digit angka).');
    }
    this.#nip = value.trim();
  }

  set nama(value) {
    if (!value || value.trim().length < 2) {
      throw new ValidasiInputError('Nama pengguna minimal 2 karakter.');
    }
    this.#nama = value.trim();
  }

  set email(value) {
    if (!value || !value.includes('@')) {
      throw new ValidasiInputError('Format email kantor tidak valid.');
    }
    this.#email = value.trim().toLowerCase();
  }

  /** PBO P9: Abstract Method (wajib di-override subclass) */
  getHakAkses() {
    throw new Error('Abstract method getHakAkses() wajib diimplementasikan oleh subclass.');
  }

  toJSON() {
    return {
      id: this.#id,
      nip: this.#nip,
      nama: this.#nama,
      email: this.#email,
      role: this.#role,
      hakAkses: this.getHakAkses()
    };
  }
}
