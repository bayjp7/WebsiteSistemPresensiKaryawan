import { AttendifyServer } from '../backend/src/app.js';

/**
 * Entrypoint Vercel Serverless Function untuk Backend REST API OOP Attendify.
 * Menjalankan seluruh endpoint `/api/*` di domain HTTPS yang sama dengan Frontend Vercel
 * tanpa memerlukan kartu kredit atau server terpisah.
 */
const server = new AttendifyServer();

export default server.app;
