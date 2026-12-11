import { BaseRepository } from './BaseRepository.js';

/**
 * Repository tabel `divisions` (PBO P5 Inheritance).
 */
export class DivisionRepository extends BaseRepository {
  constructor() {
    super('divisions');
  }

  async findAllOrdered() {
    const { data, error } = await this.db
      .from(this.tableName)
      .select('*, head:employees!fk_divisions_head(id, nip, nama, jabatan)')
      .order('kode', { ascending: true });
    if (error) throw error;
    return data || [];
  }

  async findByKode(kode) {
    const { data, error } = await this.db
      .from(this.tableName)
      .select('*')
      .eq('kode', kode)
      .maybeSingle();
    if (error) throw error;
    return data;
  }
}
