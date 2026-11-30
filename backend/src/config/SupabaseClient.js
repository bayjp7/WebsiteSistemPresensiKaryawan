import { createClient } from '@supabase/supabase-js';
import { ValidasiInputError } from '../exceptions/AppError.js';

/**
 * Wrapper OOP (Singleton & Encapsulation) untuk koneksi Supabase.
 * Menyembunyikan detail konfigurasi client agar tidak diakses sembarangan.
 */
export class SupabaseConnection {
  static #instance = null;
  #adminClient = null;
  #publicClient = null;

  constructor() {
    if (SupabaseConnection.#instance) {
      return SupabaseConnection.#instance;
    }

    const rawUrl = process.env.SUPABASE_URL;
    const url = rawUrl ? rawUrl.trim().replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '') : '';
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    const anonKey = process.env.SUPABASE_ANON_KEY?.trim();

    if (!url || !serviceKey) {
      throw new ValidasiInputError(
        'Konfigurasi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum diisi pada file .env.'
      );
    }

    this.#adminClient = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    this.#publicClient = anonKey
      ? createClient(url, anonKey, { auth: { persistSession: false } })
      : this.#adminClient;

    SupabaseConnection.#instance = this;
  }

  /**
   * Mendapatkan instance tunggal (Singleton Pattern).
   * @returns {SupabaseConnection}
   */
  static getInstance() {
    if (!SupabaseConnection.#instance) {
      new SupabaseConnection();
    }
    return SupabaseConnection.#instance;
  }

  get admin() {
    return this.#adminClient;
  }

  get public() {
    return this.#publicClient;
  }
}
