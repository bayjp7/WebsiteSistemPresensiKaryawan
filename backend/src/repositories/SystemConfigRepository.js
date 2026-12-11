import { BaseRepository } from './BaseRepository.js';

/**
 * Repository singleton row `system_configs` (id = 1).
 */
export class SystemConfigRepository extends BaseRepository {
  constructor() {
    super('system_configs');
  }

  async getSingleton() {
    const { data, error } = await this.db
      .from(this.tableName)
      .select('*')
      .eq('id', 1)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async updateSingleton(payload) {
    const { data, error } = await this.db
      .from(this.tableName)
      .update(payload)
      .eq('id', 1)
      .select('*')
      .single();
    if (error) throw error;
    this.invalidateCache(1);
    return data;
  }
}
