import { DivisionRepository } from '../repositories/DivisionRepository.js';
import { EmployeeRepository } from '../repositories/EmployeeRepository.js';
import { Divisi } from '../models/Divisi.js';
import { AuthService } from './AuthService.js';
import {
  DataTidakDitemukanError,
  DuplikatDataError,
  ValidasiInputError
} from '../exceptions/AppError.js';

/**
 * Service Manajemen Divisi (Layar 08 & Layar 08B).
 * Menerapkan PBO P13 Aggregation (`Divisi` o-- `Karyawan`).
 */
export class DivisionService {
  #divisionRepo;
  #employeeRepo;

  constructor(
    divisionRepo = new DivisionRepository(),
    employeeRepo = new EmployeeRepository()
  ) {
    this.#divisionRepo = divisionRepo;
    this.#employeeRepo = employeeRepo;
  }

  async listDivisionsWithCapacity() {
    const [divisions, employees] = await Promise.all([
      this.#divisionRepo.findAllOrdered(),
      this.#employeeRepo.findAllWithDivision()
    ]);

    return divisions.map((d) => {
      const divisiModel = new Divisi({
        id: d.id,
        kode: d.kode,
        nama: d.nama,
        kapasitasKursi: d.kapasitas_kursi
      });

      const members = employees.filter((e) => e.division_id === d.id && e.status_akun !== 'nonaktif');
      for (const m of members) {
        divisiModel.tambahAnggota(AuthService.instantiatePengguna(m));
      }

      const ringkasan = divisiModel.cetakRingkasan();
      return {
        ...d,
        jumlahAnggota: divisiModel.jumlahAnggota,
        persentaseTerisi: divisiModel.getPersentaseTerisi(),
        ringkasan,
        anggota: members.map((m) => ({
          id: m.id,
          nip: m.nip,
          nama: m.nama,
          jabatan: m.jabatan,
          status_akun: m.status_akun
        }))
      };
    });
  }

  async createDivision(payload) {
    if (!payload.kode || !payload.nama) {
      throw new ValidasiInputError('Kode dan nama divisi wajib diisi.');
    }
    const cleanKode = payload.kode.trim().toUpperCase();
    const existing = await this.#divisionRepo.findByKode(cleanKode);
    if (existing) throw new DuplikatDataError('Kode Divisi', cleanKode);

    return this.#divisionRepo.create({
      kode: cleanKode,
      nama: payload.nama.trim(),
      deskripsi: payload.deskripsi || null,
      lokasi_lantai: payload.lokasiLantai || 'Fakultas Ilmu Komputer UPNVJ (15m)',
      kapasitas_kursi: Number(payload.kapasitasKursi || 10),
      kebijakan_presensi: payload.kebijakanPresensi || 'wfo_ketat',
      head_employee_id: payload.headEmployeeId || null
    });
  }

  async updateDivision(id, payload) {
    const existing = await this.#divisionRepo.findById(id);
    if (!existing) throw new DataTidakDitemukanError('Divisi', id);

    return this.#divisionRepo.update(id, {
      kode: payload.kode ? payload.kode.trim().toUpperCase() : existing.kode,
      nama: payload.nama ? payload.nama.trim() : existing.nama,
      deskripsi: payload.deskripsi !== undefined ? payload.deskripsi : existing.deskripsi,
      lokasi_lantai: payload.lokasiLantai ?? existing.lokasi_lantai,
      kapasitas_kursi: Number(payload.kapasitasKursi ?? existing.kapasitas_kursi),
      kebijakan_presensi: payload.kebijakanPresensi ?? existing.kebijakan_presensi,
      head_employee_id:
        payload.headEmployeeId !== undefined ? payload.headEmployeeId || null : existing.head_employee_id
    });
  }
}
