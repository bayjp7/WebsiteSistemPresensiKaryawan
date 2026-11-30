import { BaseRepository } from './BaseRepository.js';

/**
 * Repository tabel `leave_requests` & Storage bucket `lampiran-izin` (Layar 05, 07, 10).
 */
export class LeaveRequestRepository extends BaseRepository {
  static BUCKET_NAME = 'lampiran-izin';

  constructor() {
    super('leave_requests');
  }

  async findByEmployee(employeeId) {
    const { data, error } = await this.db
      .from(this.tableName)
      .select(
        '*, delegasi:employees!leave_requests_delegasi_employee_id_fkey(id, nip, nama), approver:employees!leave_requests_approved_by_fkey(id, nama)'
      )
      .eq('employee_id', employeeId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async findAllWithRelations({ status = null, kategori = null } = {}) {
    let query = this.db
      .from(this.tableName)
      .select(
        '*, employee:employees!leave_requests_employee_id_fkey(id, nip, nama, jabatan, kuota_cuti_tahunan, kuota_cuti_terpakai, division:divisions!employees_division_id_fkey(id, kode, nama)), delegasi:employees!leave_requests_delegasi_employee_id_fkey(id, nip, nama)'
      )
      .order('created_at', { ascending: false });

    if (status && status !== 'semua') query = query.eq('status', status);
    if (kategori && kategori !== 'semua') query = query.eq('kategori', kategori);

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  async findTodayHybridPermission(employeeId, tanggalIso) {
    const { data, error } = await this.db
      .from(this.tableName)
      .select('*')
      .eq('employee_id', employeeId)
      .eq('kategori', 'izin')
      .in('jam_aktual', ['HYBRID_DINAS', 'HYBRID_WFH'])
      .lte('tgl_mulai', tanggalIso)
      .gte('tgl_selesai', tanggalIso)
      .order('created_at', { ascending: false })
      .limit(1);
    if (error) throw error;
    return data?.[0] || null;
  }

  async findPendingHybridRequests() {
    const { data, error } = await this.db
      .from(this.tableName)
      .select(
        '*, employee:employees!leave_requests_employee_id_fkey(id, nip, nama, jabatan, division:divisions!employees_division_id_fkey(id, kode, nama))'
      )
      .eq('kategori', 'izin')
      .in('jam_aktual', ['HYBRID_DINAS', 'HYBRID_WFH'])
      .eq('status', 'menunggu')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async uploadAttachment(employeeNip, fileName, buffer, mimeType) {
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${employeeNip}/${Date.now()}_${safeName}`;
    const { error } = await this.db.storage
      .from(LeaveRequestRepository.BUCKET_NAME)
      .upload(storagePath, buffer, {
        contentType: mimeType || 'application/octet-stream',
        upsert: false
      });
    if (error) throw error;
    return storagePath;
  }

  async createSignedAttachmentUrl(storagePath, expiresInSeconds = 300) {
    const { data, error } = await this.db.storage
      .from(LeaveRequestRepository.BUCKET_NAME)
      .createSignedUrl(storagePath, expiresInSeconds);
    if (error) throw error;
    return data?.signedUrl || null;
  }
}
