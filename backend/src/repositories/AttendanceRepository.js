import { BaseRepository } from './BaseRepository.js';

/**
 * Repository tabel `attendances` (Layar 02, 02B, 03, 03B).
 */
export class AttendanceRepository extends BaseRepository {
  constructor() {
    super('attendances');
  }

  async findTodayByEmployee(employeeId, tanggalIso) {
    const { data, error } = await this.db
      .from(this.tableName)
      .select('*')
      .eq('employee_id', employeeId)
      .eq('tanggal', tanggalIso)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async findByEmployee(employeeId, { bulan = null, status = null, limit = 60 } = {}) {
    let query = this.db
      .from(this.tableName)
      .select('*')
      .eq('employee_id', employeeId)
      .order('tanggal', { ascending: false })
      .limit(limit);

    if (status && status !== 'semua') {
      query = query.eq('status', status);
    }
    if (bulan) {
      const start = `${bulan}-01`;
      const [y, m] = bulan.split('-').map(Number);
      const nextMonth = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
      query = query.gte('tanggal', start).lt('tanggal', nextMonth);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  async findMonitoring({ tanggal = null, status = null, divisionId = null, limit = 100 } = {}) {
    let query = this.db
      .from(this.tableName)
      .select(
        '*, employee:employees!attendances_employee_id_fkey(id, nip, nama, jabatan, division_id, division:divisions!employees_division_id_fkey(id, kode, nama))'
      )
      .order('tanggal', { ascending: false })
      .order('clock_in', { ascending: false })
      .limit(limit);

    if (tanggal) query = query.eq('tanggal', tanggal);
    if (status && status !== 'semua') query = query.eq('status', status);

    const { data, error } = await query;
    if (error) throw error;

    const rows = data || [];
    if (divisionId && divisionId !== 'semua') {
      return rows.filter((row) => row.employee?.division_id === divisionId);
    }
    return rows;
  }
}
