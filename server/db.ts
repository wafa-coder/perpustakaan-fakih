import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';

function env(name: string, fallback: string): string {
  return process.env[name] || fallback;
}

const pool = mysql.createPool({
  host: env('DB_HOST', '127.0.0.1'),
  port: Number(env('DB_PORT', '3307')),
  user: env('DB_USER', 'fakih'),
  password: env('DB_PASSWORD', 'fakih_local_2026'),
  database: env('DB_NAME', 'perpustakaan_digital_fakih'),
  charset: 'utf8mb4',
  multipleStatements: true,
  waitForConnections: true,
  connectionLimit: 10,
});

export async function initSchema(): Promise<void> {
  const sql = fs.readFileSync(path.resolve(process.cwd(), 'db/schema.sql'), 'utf8');
  await pool.query(sql);
}

export async function query<T = unknown>(sql: string, params: unknown[] = []): Promise<T[]> {
  const [rows] = await pool.execute(sql, params as any[]);
  return rows as T[];
}

export async function queryOne<T = unknown>(sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] || null;
}

export { pool };
