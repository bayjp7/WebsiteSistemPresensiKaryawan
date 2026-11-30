import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

dotenv.config({
  path: resolve(dirname(fileURLToPath(import.meta.url)), '../.env')
});
import { AppError } from './exceptions/AppError.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createAttendanceRouter } from './routes/attendanceRoutes.js';
import { createLeaveRouter } from './routes/leaveRoutes.js';
import { createEmployeeRouter } from './routes/employeeRoutes.js';
import { createDivisionRouter } from './routes/divisionRoutes.js';
import { createReportRouter } from './routes/reportRoutes.js';
import { createConfigRouter } from './routes/configRoutes.js';

/**
 * Server Express OOP Utama Attendify (Langkah 2 - REST API Fullstack).
 */
export class AttendifyServer {
  #app;
  #port;

  constructor(port = process.env.PORT || 4000) {
    this.#app = express();
    this.#port = port;
    this.#configureMiddlewares();
    this.#configureRoutes();
    this.#configureErrorHandling();
  }

  get app() {
    return this.#app;
  }

  #configureMiddlewares() {
    const allowedOrigins = (process.env.FRONTEND_ORIGIN || '*')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    this.#app.use(
      cors({
        origin: (origin, callback) => {
          if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
            return callback(null, true);
          }
          // Izinkan localhost & 127.0.0.1 di port yang sama untuk kemudahan preview lokal
          const altOrigin = origin.replace('127.0.0.1', 'localhost');
          if (allowedOrigins.includes(altOrigin)) {
            return callback(null, true);
          }
          return callback(null, true);
        }
      })
    );
    this.#app.use(express.json({ limit: '5mb' }));
  }

  #configureRoutes() {
    this.#app.get('/api/health', (_req, res) => {
      res.json({
        success: true,
        service: 'Attendify Backend OOP API',
        version: '2.4.0',
        status: 'online'
      });
    });

    this.#app.use('/api/auth', createAuthRouter());
    this.#app.use('/api/attendances', createAttendanceRouter());
    this.#app.use('/api/leaves', createLeaveRouter());
    this.#app.use('/api/employees', createEmployeeRouter());
    this.#app.use('/api/divisions', createDivisionRouter());
    this.#app.use('/api/reports', createReportRouter());
    this.#app.use('/api/configs', createConfigRouter());

    this.#app.use('/api', (req, res) => {
      res.status(404).json({
        success: false,
        error: {
          name: 'NotFoundError',
          code: 'ENDPOINT_NOT_FOUND',
          message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`
        }
      });
    });
  }

  #configureErrorHandling() {
    // Global Exception Handler (PBO P11)
    this.#app.use((err, _req, res, _next) => {
      if (err instanceof AppError) {
        return res.status(err.statusCode).json(err.toJSON());
      }
      if (err?.code === '42501') {
        return res.status(500).json({
          success: false,
          error: {
            name: 'DatabasePermissionError',
            code: 'DB_PERMISSION_DENIED',
            message:
              'Izin tabel Supabase untuk service_role belum aktif. Jalankan supabase/03_grants.sql di SQL Editor Supabase.'
          }
        });
      }
      console.error('[Unhandled Error]', err);
      return res.status(500).json({
        success: false,
        error: {
          name: 'InternalServerError',
          code: 'INTERNAL_ERROR',
          message: err?.message || 'Terjadi kesalahan pada server.'
        }
      });
    });
  }

  start() {
    return this.#app.listen(this.#port, () => {
      console.log(`Attendify OOP Server berjalan di http://localhost:${this.#port}`);
    });
  }
}

const isEntrypoint = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isEntrypoint && process.env.NODE_ENV !== 'test') {
  const server = new AttendifyServer();
  server.start();
}
