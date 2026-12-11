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

  static getDisciplineCategory(persentase) {
    const p = Number(persentase || 0);
    if (p >= 95) return 'Sangat Baik';
    if (p >= 85) return 'Baik';
    if (p >= 75) return 'Cukup';
    return 'Perlu Pembinaan';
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
    const kategoriDisiplin = RekapLaporan.getDisciplineCategory(persentase);
    this.#barisRekap.push({ ...entri, persentase, kategoriDisiplin });
  }

  cetakRingkasan() {
    const totalJam = Number(
      this.#barisRekap.reduce((acc, r) => acc + Number(r.totalJam || 0), 0).toFixed(1)
    );
    const totalHadir = this.#barisRekap.reduce((acc, r) => acc + Number(r.hadirHari || 0), 0);
    const totalTerlambat = this.#barisRekap.reduce((acc, r) => acc + Number(r.terlambatKali || 0), 0);
    const totalIzin = this.#barisRekap.reduce((acc, r) => acc + Number(r.izinHari || 0), 0);
    const rataRataJam = this.#barisRekap.length
      ? Number((totalJam / this.#barisRekap.length).toFixed(1))
      : 0;
    const rataRataKehadiran = this.#barisRekap.length
      ? Number(
          (
            this.#barisRekap.reduce((acc, r) => acc + Number(r.persentase || 0), 0) /
            this.#barisRekap.length
          ).toFixed(1)
        )
      : 0;

    return {
      periode: this.#periode,
      hariKerjaEfektif: this.#hariKerjaEfektif,
      jumlahKaryawan: this.#nipTerdaftar.size,
      totalDivisi: this.#petaDivisi.size,
      totalHadir,
      totalTerlambat,
      totalIzin,
      akumulasiJamKerja: totalJam,
      rataRataJamPerKaryawan: rataRataJam,
      rataRataKehadiran,
      baris: this.#barisRekap
    };
  }

  exportToExcel() {
    const summary = this.cetakRingkasan();
    const rows = this.#barisRekap.map((r, idx) => [
      idx + 1,
      r.nip,
      r.nama,
      r.divisi,
      r.hadirHari || 0,
      r.terlambatKali || 0,
      r.izinHari || 0,
      r.totalJam || 0,
      `${r.persentase}%`,
      r.kategoriDisiplin
    ]);

    if (rows.length > 0) {
      rows.push([
        '',
        'TOTAL / RATA-RATA',
        `${summary.jumlahKaryawan} Karyawan`,
        `${summary.totalDivisi} Divisi`,
        summary.totalHadir,
        summary.totalTerlambat,
        summary.totalIzin,
        summary.akumulasiJamKerja,
        `${summary.rataRataKehadiran}%`,
        RekapLaporan.getDisciplineCategory(summary.rataRataKehadiran)
      ]);
    }

    return {
      format: 'xlsx',
      filename: `rekap_presensi_payroll_${this.#periode}.csv`,
      headers: [
        'No',
        'NIP',
        'Nama Karyawan',
        'Divisi',
        'Hadir (Hari)',
        'Terlambat (Kali)',
        'Izin / SKD (Hari)',
        'Total Jam Kerja',
        'Persentase Kehadiran',
        'Kategori Disiplin'
      ],
      rows
    };
  }

  exportToPDF(meta = {}) {
    return {
      format: 'pdf',
      filename: `laporan_presensi_resmi_${this.#periode}.pdf`,
      title: `LAPORAN REKAPITULASI PRESENSI KARYAWAN`,
      kop: {
        instansi: meta.instansi || 'UNIVERSITAS PEMBANGUNAN NASIONAL "VETERAN" JAKARTA',
        unit: meta.unit || 'FAKULTAS ILMU KOMPUTER — ATTENDIFY HRIS',
        lokasi: meta.lokasi || 'Fakultas Ilmu Komputer UPNVJ',
        alamat: meta.alamat || 'Jl. RS. Fatmawati Raya, Pondok Labu, Jakarta Selatan 12450'
      },
      penandatangan: {
        nama: meta.printedByName || 'HR Admin Lead',
        nip: meta.printedByNip || '-',
        jabatan: meta.printedByRole || 'HR Admin Lead'
      },
      generatedAt: new Date().toISOString(),
      summary: this.cetakRingkasan()
    };
  }
}
