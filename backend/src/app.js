import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { AppError } from './exceptions/AppError.js';

/**
 * Kerangka utama Express Server (akan dilengkapi route & controller pada Langkah 2).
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

  #configureMiddlewares() {
    this.#app.use(
      cors({
        origin: process.env.FRONTEND_ORIGIN || '*'
      })
    );
    this.#app.use(express.json());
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
  }

  #configureErrorHandling() {
    // Global Exception Handler (PBO P11)
    this.#app.use((err, _req, res, _next) => {
      if (err instanceof AppError) {
        return res.status(err.statusCode).json(err.toJSON());
      }
      console.error('[Unhandled Error]', err);
      return res.status(500).json({
        success: false,
        error: {
          name: 'InternalServerError',
          code: 'INTERNAL_ERROR',
          message: 'Terjadi kesalahan pada server.'
        }
      });
    });
  }

  start() {
    this.#app.listen(this.#port, () => {
      console.log(`Attendify OOP Server berjalan di http://localhost:${this.#port}`);
    });
  }
}

if (process.env.NODE_ENV !== 'test') {
  const server = new AttendifyServer();
  server.start();
}
