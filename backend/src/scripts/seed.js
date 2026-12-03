/**
 * Ejecuta seed.sql contra la base configurada en .env.
 * Uso: npm run db:seed
 */
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { pool, checkConnection } from '../db.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const seedPath = join(__dirname, '..', '..', 'seed.sql');

try {
  await checkConnection();
  console.log('[seed] Conexión OK');

  const sql = await readFile(seedPath, 'utf-8');
  await pool.query(sql);
  console.log('[seed] Esquema aplicado sobre', process.env.DB_NAME);

  const { rows } = await pool.query(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public' ORDER BY table_name`
  );
  console.log('[seed] Tablas:', rows.map((r) => r.table_name).join(', '));
} catch (err) {
  console.error('[seed] Error:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
