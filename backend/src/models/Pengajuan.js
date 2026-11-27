import { ValidasiInputError } from '../exceptions/AppError.js';
import { ValidatableContract, assertImplements } from '../interfaces/Contracts.js';

/**
 * PBO P9 (Abstract Class), P7 (Polymorphism), P10 (Interface Validatable).
 * Parent class untuk CutiTahunan, IzinSakitSKD, IzinKhusus, dan KoreksiPresensi.
 */
export class Pengajuan {
  #id;
  #employeeId;
  #tglMulai;
  #tglSelesai;
  #durasiHari;
  #alasan;
  #status;
  #catatanApproval;

  constructor({
    id = null,
    employeeId,
    tglMulai,
    tglSelesai,
    durasiHari = 1,
    alasan,
    status = 'menunggu',
    catatanApproval = null
  }) {
    if (new.target === Pengajuan) {
      throw new TypeError('Abstract class Pengajuan tidak dapat diinstansiasi langsung.');
    }
    assertImplements(this, ValidatableContract, 'Validatable');

    if (!alasan || alasan.trim().length < 5) {
      throw new ValidasiInputError('Alasan pengajuan minimal 5 karakter.');
    }

    this.#id = id;
    this.#employeeId = employeeId;
    this.#tglMulai = tglMulai;
    this.#tglSelesai = tglSelesai;
    this.#durasiHari = durasiHari;
    this.#alasan = alasan.trim();
    this.#status = status;
    this.#catatanApproval = catatanApproval;
  }

  get id() { return this.#id; }
  get employeeId() { return this.#employeeId; }
  get tglMulai() { return this.#tglMulai; }
  get tglSelesai() { return this.#tglSelesai; }
  get durasiHari() { return this.#durasiHari; }
  get alasan() { return this.#alasan; }
  get status() { return this.#status; }
  get catatanApproval() { return this.#catatanApproval; }

  setujui(_hrdId, catatan = 'Disetujui HRD') {
    this.#status = 'disetujui';
    this.#catatanApproval = catatan;
  }

  tolak(_hrdId, catatan = 'Ditolak HRD') {
    if (!catatan || catatan.trim().length < 3) {
      throw new ValidasiInputError('Catatan alasan penolakan wajib diisi.');
    }
    this.#status = 'ditolak';
    this.#catatanApproval = catatan.trim();
  }

  /** PBO P9: Abstract methods */
  validasiSyarat() {
    throw new Error('Abstract method validasiSyarat() wajib di-override.');
  }

  hitungDampakKuota() {
    throw new Error('Abstract method hitungDampakKuota() wajib di-override.');
  }

  toJSON() {
    return {
      id: this.#id,
      employeeId: this.#employeeId,
      tglMulai: this.#tglMulai,
      tglSelesai: this.#tglSelesai,
      durasiHari: this.#durasiHari,
      alasan: this.#alasan,
      status: this.#status,
      catatanApproval: this.#catatanApproval,
      dampakKuota: this.hitungDampakKuota()
    };
  }
}
