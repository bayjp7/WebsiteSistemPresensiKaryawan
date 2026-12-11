/**
 * PBO Pertemuan 11: Exception Handling & Custom Exception
 * Hierarki Custom Exception berbasis class Error bawaan JavaScript.
 */
export class AppError extends Error {
  #statusCode;
  #errorCode;

  constructor(message, statusCode = 500, errorCode = 'INTERNAL_ERROR') {
    super(message);
    this.name = this.constructor.name;
    this.#statusCode = statusCode;
    this.#errorCode = errorCode;
    Error.captureStackTrace?.(this, this.constructor);
  }

  get statusCode() {
    return this.#statusCode;
  }

  get errorCode() {
    return this.#errorCode;
  }

  toJSON() {
    return {
      success: false,
      error: {
        name: this.name,
        code: this.#errorCode,
        message: this.message
      }
    };
  }
}

export class ValidasiInputError extends AppError {
  constructor(message = 'Input tidak valid.') {
    super(message, 400, 'VALIDATION_ERROR');
  }
}

export class DiluarRadiusGeofenceError extends AppError {
  #jarakMeter;
  #batasMeter;

  constructor(jarakMeter, batasMeter = 15) {
    super(
      `Lokasi presensi berada ${jarakMeter.toFixed(1)}m dari titik kantor (batas maksimal ${batasMeter}m).`,
      422,
      'OUT_OF_GEOFENCE'
    );
    this.#jarakMeter = jarakMeter;
    this.#batasMeter = batasMeter;
  }

  get jarakMeter() {
    return this.#jarakMeter;
  }

  get batasMeter() {
    return this.#batasMeter;
  }
}

export class MockLocationTerdeteksiError extends AppError {
  constructor() {
    super('Perangkat terdeteksi menggunakan Fake GPS / Mock Location.', 403, 'MOCK_GPS_DETECTED');
  }
}

export class KuotaCutiTidakCukupError extends AppError {
  constructor(sisaKuota, diminta) {
    super(
      `Kuota cuti tidak mencukupi (tersisa ${sisaKuota} hari, diajukan ${diminta} hari).`,
      422,
      'INSUFFICIENT_LEAVE_QUOTA'
    );
  }
}

export class LampiranSkdWajibError extends AppError {
  constructor() {
    super('Izin sakit lebih dari 1 hari wajib melampirkan Surat Keterangan Dokter (SKD).', 422, 'SKD_REQUIRED');
  }
}

export class DataTidakDitemukanError extends AppError {
  constructor(entitas = 'Data', identifier = '') {
    const suffix = identifier ? ` (${identifier})` : '';
    super(`${entitas}${suffix} tidak ditemukan.`, 404, 'NOT_FOUND');
  }
}

export class DuplikatDataError extends AppError {
  constructor(field = 'NIP/Email', nilai = '') {
    super(`${field} "${nilai}" sudah terdaftar dalam sistem.`, 409, 'DUPLICATE_ENTRY');
  }
}

export class AksesDitolakError extends AppError {
  constructor(message = 'Anda tidak memiliki hak akses untuk fitur ini.') {
    super(message, 403, 'FORBIDDEN');
  }
}

export class AutentikasiGagalError extends AppError {
  constructor(message = 'Sesi tidak valid atau kredensial login salah.') {
    super(message, 401, 'UNAUTHORIZED');
  }
}
