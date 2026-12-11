import { SupabaseConnection } from '../config/SupabaseClient.js';

/**
 * PBO P9 (Abstract Repository) & P12 (Collection Map cache).
 * Menjadi superclass bagi seluruh repository tabel Supabase pada Langkah 2.
 */
export class BaseRepository {
  #tableName;
  #cache = new Map();

  constructor(tableName) {
    if (new.target === BaseRepository) {
      throw new TypeError('Abstract class BaseRepository tidak dapat diinstansiasi langsung.');
    }
    this.#tableName = tableName;
  }

  get tableName() { return this.#tableName; }
  get db() { return SupabaseConnection.getInstance().admin; }
  get cache() { return this.#cache; }

  async findAll(orderBy = 'created_at', ascending = false) {
    const { data, error } = await this.db
      .from(this.#tableName)
      .select('*')
      .order(orderBy, { ascending });
    if (error) throw error;
    return data;
  }

  async findById(id) {
    if (this.#cache.has(id)) return this.#cache.get(id);
    const { data, error } = await this.db
      .from(this.#tableName)
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    if (data) this.#cache.set(id, data);
    return data;
  }

  async create(payload) {
    const { data, error } = await this.db
      .from(this.#tableName)
      .insert(payload)
      .select('*')
      .single();
    if (error) throw error;
    if (data?.id) this.#cache.set(data.id, data);
    return data;
  }

  async update(id, payload) {
    const { data, error } = await this.db
      .from(this.#tableName)
      .update(payload)
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) throw error;
    if (data?.id) this.#cache.set(data.id, data);
    return data;
  }

  async delete(id) {
    const { error } = await this.db
      .from(this.#tableName)
      .delete()
      .eq('id', id);
    if (error) throw error;
    this.#cache.delete(id);
    return true;
  }

  invalidateCache(id = null) {
    if (id) this.#cache.delete(id);
    else this.#cache.clear();
  }
}
