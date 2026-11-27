import {
  ExportableContract,
  ReportableContract,
  assertImplements
} from '../interfaces/Contracts.js';
import { DuplikatDataError } from '../exceptions/AppError.js';

/**
 * Model untuk Layar 06 - Rekapitulasi & Ekspor Laporan (node-id=36-717).
 * Menerapkan:
 * - PBO P10: Multiple Interface Implementation (Exportable + Reportable)
 * - PBO P12: Collection Framework (Map, Set, Array)
 */
export class RekapLaporan {
  #periode;
  #hariKerjaEfektif;
  #barisRekap = [];          // Array (List)
  #nipTerdaftar = new Set(); // Set: mencegah duplikasi baris karyawan
  #petaDivisi = new Map();   // Map<kodeDivisi, Divisi>: pencarian cepat

  constructor(periode = '2026-10', hariKerjaEfektif = 22) {
    assertImplements(this, ReportableContract, 'Reportable');
    assertImplements(this, ExportableContract, 'Exportable');
    this.#periode = periode;
    this.#hariKerjaEfektif = hariKerjaEfektif;
  }

  daftarkanDivisi(divisi) {
    this.#petaDivisi.set(divisi.kode, divisi);
  }

  tambahBaris(entri) {
    if (this.#nipTerdaftar.has(entri.nip)) {
      throw new DuplikatDataError('NIP pada rekap', entri.nip);
    }
    this.#nipTerdaftar.add(entri.nip);
    const persentase = Number(
      (((entri.hadirHari || 0) / this.#hariKerjaEfektif) * 100).toFixed(1)
    );
    this.#barisRekap.push({ ...entri, persentase });
  }

  cetakRingkasan() {
    const totalJam = this.#barisRekap.reduce((acc, r) => acc + (r.totalJam || 0), 0);
    const rataRataJam = this.#barisRekap.length
      ? Number((totalJam / this.#barisRekap.length).toFixed(1))
      : 0;

    return {
      periode: this.#periode,
      hariKerjaEfektif: this.#hariKerjaEfektif,
      jumlahKaryawan: this.#nipTerdaftar.size,
      totalDivisi: this.#petaDivisi.size,
      akumulasiJamKerja: totalJam,
      rataRataJamPerKaryawan: rataRataJam,
      baris: this.#barisRekap
    };
  }

  exportToExcel() {
    return {
      format: 'xlsx',
      filename: `rekap_presensi_${this.#periode}.xlsx`,
      headers: ['Karyawan', 'NIP', 'Divisi', 'Hadir', 'Terlambat', 'Izin / SKD', 'Total Jam', 'Persentase'],
      rows: this.#barisRekap.map((r) => [
        r.nama,
        r.nip,
        r.divisi,
        `${r.hadirHari} Hari`,
        `${r.terlambatKali} Kali`,
        `${r.izinHari} Hari`,
        `${r.totalJam} Jam`,
        `${r.persentase}%`
      ])
    };
  }

  exportToPDF() {
    return {
      format: 'pdf',
      filename: `laporan_presensi_resmi_${this.#periode}.pdf`,
      title: `REKAPITULASI & LAPORAN PRESENSI - ${this.#periode}`,
      summary: this.cetakRingkasan()
    };
  }
}
