import { BaseRepository } from './BaseRepository.js';

/**
 * Repository tabel `employees` (PBO P5 Inheritance).
 */
export class EmployeeRepository extends BaseRepository {
  constructor() {
    super('employees');
  }

  async findAllWithDivision() {
    const { data, error } = await this.db
      .from(this.tableName)
      .select('*, division:divisions!employees_division_id_fkey(id, kode, nama, kebijakan_presensi)')
      .order('nama', { ascending: true });
    if (error) throw error;
    return data || [];
  }

  async findByIdWithDivision(id) {
    const { data, error } = await this.db
      .from(this.tableName)
      .select('*, division:divisions!employees_division_id_fkey(id, kode, nama, kebijakan_presensi, lokasi_lantai)')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async findByNip(nip) {
    const { data, error } = await this.db
      .from(this.tableName)
      .select('*, division:divisions!employees_division_id_fkey(id, kode, nama, kebijakan_presensi, lokasi_lantai)')
      .eq('nip', nip)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async findByEmail(email) {
    const { data, error } = await this.db
      .from(this.tableName)
      .select('*, division:divisions!employees_division_id_fkey(id, kode, nama, kebijakan_presensi, lokasi_lantai)')
      .eq('email', email.toLowerCase())
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async findByAuthUserId(authUserId) {
    const { data, error } = await this.db
      .from(this.tableName)
      .select('*, division:divisions!employees_division_id_fkey(id, kode, nama, kebijakan_presensi, lokasi_lantai)')
      .eq('auth_user_id', authUserId)
      .maybeSingle();
    if (error) throw error;
    return data;
  }
}
