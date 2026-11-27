import { Pengguna } from './Pengguna.js';

/**
 * PBO P5 (Inheritance) & P13 (Association: AdminHRD memverifikasi Presensi & Pengajuan).
 */
export class AdminHRD extends Pengguna {
  #levelAdmin;

  constructor({ id = null, nip, nama, email, levelAdmin = 'HR Admin Lead' }) {
    super({ id, nip, nama, email, role: 'hrd' });
    this.#levelAdmin = levelAdmin;
  }

  get levelAdmin() { return this.#levelAdmin; }

  /**
   * PBO P13: Association (AdminHRD berinteraksi dengan object Presensi).
   */
  verifikasiPresensi(presensi, keputusan, catatan = '') {
    return presensi.konfirmasiHRD(this.id, keputusan, catatan);
  }

  /**
   * PBO P13: Association (AdminHRD memproses object Pengajuan secara polimorfik).
   */
  prosesApproval(pengajuan, disetujui, catatan = '') {
    if (disetujui) {
      pengajuan.setujui(this.id, catatan);
    } else {
      pengajuan.tolak(this.id, catatan);
    }
    return pengajuan;
  }

  getHakAkses() {
    return [
      'hrd:monitoring',
      'hrd:karyawan:crud',
      'hrd:divisi:crud',
      'hrd:approval',
      'hrd:laporan:export',
      'hrd:geofence:config'
    ];
  }
}
