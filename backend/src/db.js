import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

/**
 * Construye el connection string de PostgreSQL a partir de las variables DB_*.
 * - Local (Docker): DB_SSL=false
 * - Supabase (prod): DB_SSL=true
 */
function buildConnectionString() {
  const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME } = process.env;

  if (!DB_HOST || !DB_PORT || !DB_USER || !DB_PASSWORD || !DB_NAME) {
    console.error(
      '[db] Faltan variables de entorno. Copiá .env.example a .env y completá ' +
        'DB_HOST, DB_PORT, DB_USER, DB_PASSWORD y DB_NAME.'
    );
    process.exit(1);
  }

  const password = encodeURIComponent(DB_PASSWORD);
  return `postgresql://${DB_USER}:${password}@${DB_HOST}:${DB_PORT}/${DB_NAME}`;
}

export const pool = new Pool({
  connectionString: buildConnectionString(),
  ssl:
    String(process.env.DB_SSL).toLowerCase() === 'true'
      ? { rejectUnauthorized: false }
      : false,
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on('error', (err) => {
  console.error('[db] Error inesperado del pool:', err.message);
});

/**
 * Helper de consulta.
 * @param {string} text SQL con placeholders ($1, $2...)
 * @param {any[]} params parámetros posicionales
 */
export async function query(text, params = []) {
  const res = await pool.query(text, params);
  return res;
}

/** Verifica la conexión con un SELECT 1. Lanza error legible si falla. */
export async function checkConnection() {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch (err) {
    const { DB_HOST, DB_PORT, DB_NAME } = process.env;
    throw new Error(
      `No se pudo conectar a postgresql://${DB_HOST}:${DB_PORT}/${DB_NAME}. ` +
        `Verificá que el contenedor esté levantado (docker ps) y que .env tenga los valores correctos. ` +
        `Detalle: ${err.message}`
    );
  }
}
