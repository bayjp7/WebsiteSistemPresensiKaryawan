import { RecapRepository } from '../repositories/RecapRepository.js';
import { DivisionRepository } from '../repositories/DivisionRepository.js';
import { LeaveRequestRepository } from '../repositories/LeaveRequestRepository.js';
import { SystemConfigRepository } from '../repositories/SystemConfigRepository.js';
import { Divisi } from '../models/Divisi.js';
import { RekapLaporan } from '../models/RekapLaporan.js';

/**
 * Service Rekapitulasi & Ekspor Laporan Bulanan (Layar 06).
 * Menggunakan PBO P10 (Reportable & Exportable) dan P12 (Map, Set, Array).
 */
export class ReportService {
  #recapRepo;
  #divisionRepo;
  #leaveRepo;
  #configRepo;

  constructor(
    recapRepo = new RecapRepository(),
    divisionRepo = new DivisionRepository(),
    leaveRepo = new LeaveRequestRepository(),
    configRepo = new SystemConfigRepository()
  ) {
    this.#recapRepo = recapRepo;
    this.#divisionRepo = divisionRepo;
    this.#leaveRepo = leaveRepo;
    this.#configRepo = configRepo;
  }

  async #buildRekapLaporan({ periode = '2026-10', divisionKode = 'semua', hariKerjaEfektif = 22 } = {}) {
    const [recapRows, divisions, approvedLeaves] = await Promise.all([
      this.#recapRepo.findMonthlyRecap({ periode, divisionKode }),
      this.#divisionRepo.findAllOrdered(),
      this.#leaveRepo.findAllWithRelations({ status: 'disetujui' })
    ]);

    const rekap = new RekapLaporan(periode, Number(hariKerjaEfektif || 22));
    for (const d of divisions) {
      rekap.daftarkanDivisi(
        new Divisi({ id: d.id, kode: d.kode, nama: d.nama, kapasitasKursi: d.kapasitas_kursi })
      );
    }

    // Agregasi per NIP agar setiap karyawan muncul unik satu kali (Set di RekapLaporan)
    const mapPerNip = new Map();
    for (const row of recapRows) {
      const current = mapPerNip.get(row.nip) || {
        nip: row.nip,
        nama: row.nama,
        divisi: row.division_nama || row.division_kode || '-',
        divisionKode: row.division_kode || '-',
        hadirHari: 0,
        terlambatKali: 0,
        izinHari: 0,
        totalJam: 0
      };
      if (row.periode_bulan === `${periode}-01`) {
        current.hadirHari += Number(row.total_hadir_hari || 0);
        current.terlambatKali += Number(row.total_terlambat_kali || 0);
        current.totalJam = Number((current.totalJam + Number(row.total_jam_kerja || 0)).toFixed(1));
      }
      mapPerNip.set(row.nip, current);
    }

    // Hitung total hari izin/sakit/cuti yang disetujui pada periode tersebut
    for (const lv of approvedLeaves) {
      if (!lv.tgl_mulai?.startsWith(periode)) continue;
      const nip = lv.employee?.nip;
      if (nip && mapPerNip.has(nip)) {
        mapPerNip.get(nip).izinHari += Number(lv.durasi_hari || 0);
      }
    }

    for (const entri of mapPerNip.values()) {
      rekap.tambahBaris(entri);
    }

    return rekap;
  }

  async getRecapSummary(params) {
    const rekap = await this.#buildRekapLaporan(params);
    return rekap.cetakRingkasan();
  }

  async exportExcel(params) {
    const rekap = await this.#buildRekapLaporan(params);
    return rekap.exportToExcel();
  }

  async exportPDF(params, requesterRow = null) {
    const [rekap, cfg] = await Promise.all([
      this.#buildRekapLaporan(params),
      this.#configRepo?.getSingleton ? this.#configRepo.getSingleton().catch(() => null) : Promise.resolve(null)
    ]);

    return rekap.exportToPDF({
      lokasi: cfg?.nama_lokasi || 'Fakultas Ilmu Komputer UPNVJ',
      alamat: cfg?.alamat_lengkap || 'Jl. RS. Fatmawati Raya, Pondok Labu, Jakarta Selatan 12450',
      printedByName: requesterRow?.nama || 'HR Admin Lead',
      printedByNip: requesterRow?.nip || '-',
      printedByRole: requesterRow?.jabatan || 'HR Admin Lead'
    });
  }
}
