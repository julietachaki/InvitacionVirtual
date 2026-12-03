/**
 * Verifica la conexión a la base de datos sin modificar nada.
 * Útil para probar las credenciales de Supabase antes de configurar Vercel.
 *
 * Uso:  npm run db:check
 *
 * Para probar Supabase sin tocar tu .env (PowerShell), pasá las variables por entorno:
 *   $env:DB_HOST="aws-0-XXXX.pooler.supabase.com"
 *   $env:DB_PORT="6543"
 *   $env:DB_USER="postgres.XXXXXXXX"
 *   $env:DB_PASSWORD="tu-password-de-supabase"
 *   $env:DB_NAME="postgres"
 *   $env:DB_SSL="true"
 *   npm run db:check
 */
import 'dotenv/config';
import { pool, checkConnection } from '../db.js';

const { DB_HOST, DB_PORT, DB_USER, DB_NAME, DB_SSL } = process.env;

function ocultar(texto) {
  return texto ? `******** (${String(texto).length} caracteres)` : '(vacío)';
}

console.log('[db:check] Conectando a:');
console.log(`  host:     ${DB_HOST}`);
console.log(`  puerto:   ${DB_PORT}`);
console.log(`  usuario:  ${DB_USER}`);
console.log(`  base:     ${DB_NAME}`);
console.log(`  ssl:      ${DB_SSL}`);
console.log(`  password: ${ocultar(process.env.DB_PASSWORD)}`);

try {
  await checkConnection();
  console.log('[db:check] ✓ Conexión OK');

  const { rows: tablas } = await pool.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name
  `);
  console.log('[db:check] Tablas:', tablas.map((t) => t.table_name).join(', ') || '(ninguna)');

  const requeridas = ['invitados', 'invitados_brindis', 'event_config', 'event_config_brindis'];
  const faltantes = requeridas.filter(
    (t) => !tablas.some((r) => r.table_name === t)
  );
  if (faltantes.length) {
    console.log('[db:check] ⚠ Faltan tablas:', faltantes.join(', '));
    console.log('[db:check]   Cargá el esquema con:  npm run db:seed   (o pegando seed.sql en el SQL Editor)');
    process.exitCode = 1;
  } else {
    const { rows } = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM invitados)          AS cena,
        (SELECT COUNT(*)::int FROM invitados_brindis)  AS brindis
    `);
    console.log(`[db:check] ✓ Esquema completo — registros: cena=${rows[0].cena}, brindis=${rows[0].brindis}`);
  }
} catch (err) {
  console.error('[db:check] ✗ Error:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
