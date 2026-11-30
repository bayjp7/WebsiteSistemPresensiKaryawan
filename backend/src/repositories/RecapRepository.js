import { BaseRepository } from './BaseRepository.js';

/**
 * Repository SQL View `v_monthly_attendance_recap` (Layar 06).
 */
export class RecapRepository extends BaseRepository {
  constructor() {
    super('v_monthly_attendance_recap');
  }

  async findMonthlyRecap({ periode = null, divisionKode = null } = {}) {
    let query = this.db.from(this.tableName).select('*');
    if (divisionKode && divisionKode !== 'semua') {
      query = query.eq('division_kode', divisionKode);
    }
    const { data, error } = await query;
    if (error) throw error;

    const rows = data || [];
    if (!periode) return rows;

    // View memunculkan baris dengan periode_bulan = 'YYYY-MM-01' atau null (karyawan belum ada log di bulan itu)
    const targetDate = `${periode}-01`;
    return rows.filter((r) => r.periode_bulan === targetDate || r.periode_bulan === null);
  }
}
